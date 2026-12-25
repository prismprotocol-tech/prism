// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

interface ICredit {
    function transferFrom(address from, address to, uint256 value) external returns (bool);
    function transfer(address to, uint256 value) external returns (bool);
    function burn(uint256 value) external;
}

/// @title PRISM Compute Escrow
/// @notice Holds a renter's credits while a GPU runs.
///         The settler (the PRISM compute server) can only:
///           - start a job, which starts the clock,
///           - burn the minutes a running job has really used (never more than
///             the minutes that have passed since it started),
///           - close a job and return the rest, or cancel a job that never
///             started and return everything.
///         It can never send credits anywhere except back to the renter, or burn them.
///         The renter can always get out on their own:
///           - a job that has not started after 15 minutes can be cancelled for a full refund,
///           - any job can be force-closed 30 minutes after `requestClose`, even while
///             paused, returning everything not yet settled.
///         The owner can only set listings, set the settler and pause new jobs.
contract ComputeEscrow {
    uint256 public constant START_TIMEOUT = 15 minutes;
    uint256 public constant FORCE_DELAY = 30 minutes;
    uint256 public constant MAX_SSH_KEY = 1000;

    enum State { None, Pending, Running, Closed }

    struct Listing { uint128 perMinute; bool active; string name; }

    struct Job {
        address user;
        uint32 listing;
        State state;
        uint64 opened;
        uint64 started;
        uint64 stopAt;      // set by the renter's stop; the clock stops here
        uint64 closeReq;    // set by requestClose
        uint128 perMinute;  // price locked when the job opened
        uint128 locked;     // credits held for this job
        uint128 used;       // credits already burned
    }

    ICredit public immutable credit;
    address public immutable owner;
    address public settler;
    bool public paused;
    uint256 public jobCount;
    mapping(uint256 => Listing) public listings;
    mapping(uint256 => Job) public jobs;

    event ListingSet(uint256 indexed id, string name, uint256 perMinute, bool active);
    event SettlerSet(address settler);
    event Paused(bool paused);
    event Opened(uint256 indexed id, address indexed user, uint256 indexed listing, uint256 perMinute, uint256 minutes_, string sshKey);
    event Extended(uint256 indexed id, uint256 minutes_, uint256 credits);
    event Started(uint256 indexed id, uint256 at);
    event Settled(uint256 indexed id, uint256 minutesUsed, uint256 burned);
    event StopRequested(uint256 indexed id, uint256 at);
    event CloseRequested(uint256 indexed id, uint256 at);
    /// The public receipt for every job.
    event Closed(uint256 indexed id, address indexed user, uint256 indexed listing, uint256 minutesUsed, uint256 burned, uint256 refunded, uint8 how);

    error NotOwner();
    error NotSettler();
    error NotRenter();
    error IsPaused();
    error ZeroAddress();
    error BadListing();
    error BadMinutes();
    error BadKey();
    error BadState();
    error TooEarly();
    error OverTime();
    error TransferFailed();

    modifier onlyOwner() { if (msg.sender != owner) revert NotOwner(); _; }
    modifier onlySettler() { if (msg.sender != settler) revert NotSettler(); _; }

    constructor(address credit_, address settler_) {
        if (credit_ == address(0) || settler_ == address(0)) revert ZeroAddress();
        credit = ICredit(credit_);
        owner = msg.sender;
        settler = settler_;
        emit SettlerSet(settler_);
    }

    // ---------- owner ----------
    function setListing(uint256 id, string calldata name, uint128 perMinute, bool active) external onlyOwner {
        if (perMinute == 0 || id > type(uint32).max) revert BadListing();
        listings[id] = Listing(perMinute, active, name);
        emit ListingSet(id, name, perMinute, active);
    }
    function setSettler(address s) external onlyOwner { if (s == address(0)) revert ZeroAddress(); settler = s; emit SettlerSet(s); }
    function setPaused(bool p) external onlyOwner { paused = p; emit Paused(p); }

    // ---------- renter ----------
    /// @notice Lock credits for `minutes_` minutes on a listing. Approve exactly perMinute*minutes_ first.
    function open(uint256 listing, uint256 minutes_, string calldata sshKey) external returns (uint256 id) {
        if (paused) revert IsPaused();
        Listing storage l = listings[listing];
        if (!l.active) revert BadListing();
        if (minutes_ == 0 || minutes_ > 30 days / 1 minutes) revert BadMinutes();
        uint256 len = bytes(sshKey).length;
        if (len < 16 || len > MAX_SSH_KEY) revert BadKey();
        uint256 amount = uint256(l.perMinute) * minutes_;
        id = jobCount++;
        jobs[id] = Job(msg.sender, uint32(listing), State.Pending, uint64(block.timestamp), 0, 0, 0, l.perMinute, uint128(amount), 0);
        if (!credit.transferFrom(msg.sender, address(this), amount)) revert TransferFailed();
        emit Opened(id, msg.sender, listing, l.perMinute, minutes_, sshKey);
    }

    /// @notice Add minutes to a job that is waiting or running, at the price locked at open.
    function extend(uint256 id, uint256 minutes_) external {
        if (paused) revert IsPaused();
        Job storage j = jobs[id];
        if (j.user != msg.sender) revert NotRenter();
        if ((j.state != State.Pending && j.state != State.Running) || j.stopAt != 0 || j.closeReq != 0) revert BadState();
        if (minutes_ == 0 || minutes_ > 30 days / 1 minutes) revert BadMinutes();
        uint256 amount = uint256(j.perMinute) * minutes_;
        j.locked += uint128(amount);
        if (!credit.transferFrom(msg.sender, address(this), amount)) revert TransferFailed();
        emit Extended(id, minutes_, amount);
    }

    /// @notice Stop the machine. A waiting job is refunded in full now; a running job's clock stops now.
    function stop(uint256 id) external {
        Job storage j = jobs[id];
        if (j.user != msg.sender) revert NotRenter();
        if (j.state == State.Pending) { _close(id, j, 0); return; }
        if (j.state != State.Running || j.stopAt != 0) revert BadState();
        j.stopAt = uint64(block.timestamp);
        emit StopRequested(id, block.timestamp);
    }

    /// @notice Full refund for a job the platform has not started within 15 minutes.
    function cancelUnstarted(uint256 id) external {
        Job storage j = jobs[id];
        if (j.user != msg.sender) revert NotRenter();
        if (j.state != State.Pending) revert BadState();
        if (block.timestamp < j.opened + START_TIMEOUT) revert TooEarly();
        _close(id, j, 2);
    }

    /// @notice Start the 30-minute countdown to a force close. Also stops the clock.
    function requestClose(uint256 id) external {
        Job storage j = jobs[id];
        if (j.user != msg.sender) revert NotRenter();
        if (j.state != State.Pending && j.state != State.Running) revert BadState();
        if (j.closeReq != 0) revert BadState();
        j.closeReq = uint64(block.timestamp);
        if (j.state == State.Running && j.stopAt == 0) j.stopAt = uint64(block.timestamp);
        emit CloseRequested(id, block.timestamp);
    }

    /// @notice Close without the platform, 30 minutes after requestClose. Works while paused.
    ///         Everything not already settled comes back.
    function forceClose(uint256 id) external {
        Job storage j = jobs[id];
        if (j.user != msg.sender) revert NotRenter();
        if (j.state != State.Pending && j.state != State.Running) revert BadState();
        if (j.closeReq == 0 || block.timestamp < j.closeReq + FORCE_DELAY) revert TooEarly();
        _close(id, j, 3);
    }

    // ---------- settler ----------
    function start(uint256 id) external onlySettler {
        Job storage j = jobs[id];
        if (j.state != State.Pending || j.closeReq != 0) revert BadState();
        j.state = State.Running;
        j.started = uint64(block.timestamp);
        emit Started(id, block.timestamp);
    }

    /// @notice Burn credits for `totalMinutes` used so far (a running total, not a delta).
    function settle(uint256 id, uint256 totalMinutes) external onlySettler {
        Job storage j = jobs[id];
        if (j.state != State.Running) revert BadState();
        _settle(id, j, totalMinutes);
    }

    /// @notice Settle `totalMinutes`, then close and return the rest to the renter.
    function close(uint256 id, uint256 totalMinutes) external onlySettler {
        Job storage j = jobs[id];
        if (j.state == State.Pending) { if (totalMinutes != 0) revert OverTime(); _close(id, j, 1); return; }
        if (j.state != State.Running) revert BadState();
        _settle(id, j, totalMinutes);
        _close(id, j, 0);
    }

    // ---------- views ----------
    /// @notice Started minutes so far, counting any started minute as a full one.
    function elapsedMinutes(uint256 id) public view returns (uint256) {
        Job storage j = jobs[id];
        if (j.started == 0) return 0;
        uint256 end = j.stopAt != 0 ? j.stopAt : block.timestamp;
        if (end <= j.started) return 0;
        return (end - j.started + 59) / 60;
    }
    function minutesPaid(uint256 id) external view returns (uint256) { Job storage j = jobs[id]; return j.locked / j.perMinute; }

    // ---------- internal ----------
    function _settle(uint256 id, Job storage j, uint256 totalMinutes) private {
        uint256 cost = totalMinutes * j.perMinute;
        if (totalMinutes > elapsedMinutes(id) || cost > j.locked) revert OverTime();
        if (cost < j.used) revert BadMinutes();
        uint256 burn_ = cost - j.used;
        if (burn_ == 0) return;
        j.used = uint128(cost);
        credit.burn(burn_);
        emit Settled(id, totalMinutes, burn_);
    }

    /// how: 0 closed normally, 1 cancelled by the platform, 2 never started, 3 force closed
    function _close(uint256 id, Job storage j, uint8 how) private {
        j.state = State.Closed;
        uint256 refund = j.locked - j.used;
        if (refund != 0 && !credit.transfer(j.user, refund)) revert TransferFailed();
        emit Closed(id, j.user, j.listing, j.used / j.perMinute, j.used, refund, how);
    }
}
