// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

interface IERC20 {
    function totalSupply() external view returns (uint256);
    function balanceOf(address) external view returns (uint256);
    function transfer(address, uint256) external returns (bool);
    function transferFrom(address, address, uint256) external returns (bool);
}

/// @title PRISM staking
/// @notice Stake PRISM, earn the reward token (tokenized NVDA).
/// A wallet's share of each round is its stake divided by the WHOLE PRISM supply (`base`),
/// not by what is staked. If only a few wallets stake, they get only their slice and the rest
/// stays in the contract and rolls into later rounds. It never goes back to the team.
/// Each top-up is paid out evenly over `duration` seconds, so staking just before a top-up
/// earns only a small slice. Stakers can unstake and claim at any time. The owner can add
/// rewards, change the payout length between rounds and pause NEW stakes. The owner can never
/// touch staked PRISM or rewards already added.
contract PrismStaking {
    IERC20 public immutable stakeToken;
    IERC20 public immutable rewardToken;
    uint256 public immutable base;      // share denominator: set at deploy, at most the PRISM supply

    address public owner;
    address public pendingOwner;
    bool public stakingPaused;

    uint256 public duration = 7 days;
    uint256 public periodFinish;
    uint256 public rewardRate;          // reward per second, scaled by 1e18
    uint256 public lastUpdate;
    uint256 public rewardPerTokenStored; // scaled by 1e18 (on top of rewardRate scale)
    uint256 public queued;              // reward that fell in a time with nobody staked, scaled by 1e18

    uint256 public totalStaked;
    uint256 public totalAdded;          // all rewards ever added
    uint256 public totalClaimed;        // all rewards ever claimed
    uint256 public rounds;              // number of top-ups
    uint256 public stakers;             // wallets with a stake right now

    mapping(address => uint256) public staked;
    mapping(address => uint256) public paidPerToken;
    mapping(address => uint256) public owed;
    mapping(address => uint256) public claimedBy;

    uint256 private lock = 1;

    event Staked(address indexed user, uint256 amount);
    event Unstaked(address indexed user, uint256 amount);
    event Claimed(address indexed user, uint256 amount);
    event RewardAdded(uint256 indexed round, uint256 amount, uint256 rewardRate, uint256 periodFinish);
    event DurationSet(uint256 duration);
    event StakingPaused(bool paused);
    event OwnershipTransferStarted(address indexed from, address indexed to);
    event OwnershipTransferred(address indexed from, address indexed to);
    event Recovered(address indexed token, uint256 amount);
    event RoundStopped(uint256 movedToKept);
    event KeptWithdrawn(address indexed to, uint256 amount);

    error NotOwner();
    error Zero();
    error Paused();
    error TooMuch();
    error RoundRunning();
    error BadDuration();
    error Protected();
    error TransferFailed();
    error Reentrant();
    error NoRound();

    modifier onlyOwner() { if (msg.sender != owner) revert NotOwner(); _; }
    modifier nonReentrant() { if (lock != 1) revert Reentrant(); lock = 2; _; lock = 1; }
    modifier update(address a) {
        _sync();
        if (a != address(0)) { owed[a] = earned(a); paidPerToken[a] = rewardPerTokenStored; }
        _;
    }

    constructor(address stake_, address reward_, address owner_, uint256 base_) {
        if (stake_ == address(0) || reward_ == address(0) || owner_ == address(0) || stake_ == reward_) revert Zero();
        stakeToken = IERC20(stake_); rewardToken = IERC20(reward_); owner = owner_;
        if (base_ == 0 || base_ > IERC20(stake_).totalSupply()) revert Zero(); base = base_;
        emit OwnershipTransferred(address(0), owner_);
    }

    // ---------- views ----------
    function lastTime() public view returns (uint256) { return block.timestamp < periodFinish ? block.timestamp : periodFinish; }

    function rewardPerToken() public view returns (uint256) {
        uint256 t = lastTime(); if (t <= lastUpdate) return rewardPerTokenStored;
        return rewardPerTokenStored + (t - lastUpdate) * rewardRate / _den();
    }

    function earned(address a) public view returns (uint256) {
        return owed[a] + staked[a] * (rewardPerToken() - paidPerToken[a]) / 1e18;
    }

    /// reward kept for later rounds (not yet paid to anyone)
    function kept() external view returns (uint256) {
        uint256 q = queued; uint256 t = lastTime();
        if (t > lastUpdate && totalStaked < _den()) q += (t - lastUpdate) * rewardRate * (_den() - totalStaked) / _den();
        return q / 1e18;
    }

    /// reward still to be paid out in the current round
    function remaining() external view returns (uint256) {
        return block.timestamp >= periodFinish ? 0 : (periodFinish - block.timestamp) * rewardRate / 1e18;
    }

    /// reward paid per day to all stakers together right now
    function perDay() external view returns (uint256) {
        return block.timestamp >= periodFinish ? 0 : rewardRate * 1 days / 1e18;
    }

    // ---------- stakers ----------
    function stake(uint256 amount) external nonReentrant update(msg.sender) {
        if (stakingPaused) revert Paused();
        if (amount == 0) revert Zero();
        uint256 before = stakeToken.balanceOf(address(this));
        _pull(stakeToken, msg.sender, amount);
        uint256 got = stakeToken.balanceOf(address(this)) - before; // works for tokens that take a fee on transfer
        if (got == 0) revert Zero();
        if (staked[msg.sender] == 0) stakers++;
        staked[msg.sender] += got; totalStaked += got;
        emit Staked(msg.sender, got);
    }

    function unstake(uint256 amount) public nonReentrant update(msg.sender) {
        if (amount == 0) revert Zero();
        if (amount > staked[msg.sender]) revert TooMuch();
        staked[msg.sender] -= amount; totalStaked -= amount;
        if (staked[msg.sender] == 0) stakers--;
        _send(stakeToken, msg.sender, amount);
        emit Unstaked(msg.sender, amount);
    }

    function claim() public nonReentrant update(msg.sender) {
        uint256 r = owed[msg.sender];
        if (r > 0) {
            owed[msg.sender] = 0; claimedBy[msg.sender] += r; totalClaimed += r;
            _send(rewardToken, msg.sender, r);
            emit Claimed(msg.sender, r);
        }
    }

    function exit() external { unstake(staked[msg.sender]); claim(); }

    // ---------- owner ----------
    /// Pulls `amount` reward from the caller (exact approval) and pays it out over `duration`.
    /// Whatever is left of the running round is added to it.
    function addReward(uint256 amount) external onlyOwner nonReentrant update(address(0)) {
        if (amount == 0) revert Zero();
        uint256 before = rewardToken.balanceOf(address(this));
        _pull(rewardToken, msg.sender, amount);
        uint256 got = rewardToken.balanceOf(address(this)) - before;
        uint256 total = got * 1e18 + queued; queued = 0;
        if (block.timestamp < periodFinish) total += (periodFinish - block.timestamp) * rewardRate;
        rewardRate = total / duration;
        if (rewardRate == 0) revert Zero();
        lastUpdate = block.timestamp; periodFinish = block.timestamp + duration;
        totalAdded += got; rounds++;
        emit RewardAdded(rounds, got, rewardRate, periodFinish);
    }

    function setDuration(uint256 d) external onlyOwner {
        if (block.timestamp < periodFinish) revert RoundRunning();
        if (d < 1 days || d > 90 days) revert BadDuration();
        duration = d; emit DurationSet(d);
    }

    /// Ends the running round now. What stakers earned so far stays theirs;
    /// the part not paid out yet moves to the kept pool.
    function stopRound() external onlyOwner nonReentrant update(address(0)) {
        if (block.timestamp >= periodFinish) revert NoRound();
        uint256 left = (periodFinish - block.timestamp) * rewardRate;
        queued += left; periodFinish = block.timestamp; rewardRate = 0;
        emit RoundStopped(left / 1e18);
    }

    /// Owner takes back reward that no staker earned (the kept pool). 0 = all of it.
    /// Rewards already earned by stakers can never be taken.
    function withdrawKept(uint256 amount) external onlyOwner nonReentrant update(address(0)) {
        uint256 a = amount == 0 ? queued / 1e18 : amount;
        if (a == 0) revert Zero();
        if (a * 1e18 > queued) revert TooMuch();
        queued -= a * 1e18;
        _send(rewardToken, owner, a);
        emit KeptWithdrawn(owner, a);
    }

    /// Only stops NEW stakes. Unstake and claim always work.
    function pauseStaking(bool p) external onlyOwner { stakingPaused = p; emit StakingPaused(p); }

    /// Returns tokens sent here by mistake. Never the staked token or the reward token.
    function recover(address token, uint256 amount) external onlyOwner {
        if (token == address(stakeToken) || token == address(rewardToken)) revert Protected();
        _send(IERC20(token), owner, amount); emit Recovered(token, amount);
    }

    function transferOwnership(address to) external onlyOwner { pendingOwner = to; emit OwnershipTransferStarted(owner, to); }
    function acceptOwnership() external {
        if (msg.sender != pendingOwner) revert NotOwner();
        emit OwnershipTransferred(owner, msg.sender); owner = msg.sender; pendingOwner = address(0);
    }

    // ---------- internal ----------
    function _sync() private {
        uint256 t = lastTime();
        if (t > lastUpdate) {
            uint256 d = _den();
            if (totalStaked < d) queued += (t - lastUpdate) * rewardRate * (d - totalStaked) / d; // unstaked share rolls into the next round
        }
        rewardPerTokenStored = rewardPerToken();
        lastUpdate = t;
    }
    function _den() private view returns (uint256) { return totalStaked > base ? totalStaked : base; }
    /// share of every round that stakers get right now, in basis points (10000 = all)
    function shareBps() external view returns (uint256) { return totalStaked * 10000 / _den(); }
    function _pull(IERC20 t, address from, uint256 v) private { _ok(address(t), abi.encodeCall(IERC20.transferFrom, (from, address(this), v))); }
    function _send(IERC20 t, address to, uint256 v) private { _ok(address(t), abi.encodeCall(IERC20.transfer, (to, v))); }
    function _ok(address t, bytes memory data) private {
        (bool s, bytes memory r) = t.call(data);
        if (!s || (r.length > 0 && !abi.decode(r, (bool))) || t.code.length == 0) revert TransferFailed();
    }
}
