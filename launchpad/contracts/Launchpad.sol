// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

// PRISM Launchpad: launch a token on PRISM Chain, pair it with PRISM or any token, and swap.
// Pools are constant-product (x*y=k) with a 0.3% fee that stays in the pool for liquidity providers.
// Launched pools also take a trade fee in the quote token: the creator picks their own share (0% to 5%) at launch,
// plus a fixed 1% to the PRISM team. Both are fixed forever once the token is launched.
// No admin keys: nobody can pause, mint, change fees or move anyone's funds.

interface IERC20 {
    function totalSupply() external view returns (uint256);
    function balanceOf(address) external view returns (uint256);
    function transfer(address to, uint256 v) external returns (bool);
    function transferFrom(address f, address to, uint256 v) external returns (bool);
    function approve(address s, uint256 v) external returns (bool);
    function allowance(address o, address s) external view returns (uint256);
}

library Safe {
    function transfer(address t, address to, uint256 v) internal {
        (bool ok, bytes memory r) = t.call(abi.encodeWithSelector(0xa9059cbb, to, v));
        require(ok && (r.length == 0 || abi.decode(r, (bool))), "transfer failed");
    }
    function transferFrom(address t, address f, address to, uint256 v) internal {
        (bool ok, bytes memory r) = t.call(abi.encodeWithSelector(0x23b872dd, f, to, v));
        require(ok && (r.length == 0 || abi.decode(r, (bool))), "transferFrom failed");
    }
    function sendPrism(address to, uint256 v) internal {
        (bool ok, ) = to.call{value: v}("");
        require(ok, "PRISM send failed");
    }
}

contract ERC20 {
    string public name;
    string public symbol;
    uint8 public constant decimals = 18;
    uint256 public totalSupply;
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    function _mint(address to, uint256 v) internal { totalSupply += v; balanceOf[to] += v; emit Transfer(address(0), to, v); }
    function _burn(address f, uint256 v) internal { balanceOf[f] -= v; totalSupply -= v; emit Transfer(f, address(0), v); }
    function _move(address f, address to, uint256 v) internal { balanceOf[f] -= v; balanceOf[to] += v; emit Transfer(f, to, v); }
    function approve(address s, uint256 v) external returns (bool) { allowance[msg.sender][s] = v; emit Approval(msg.sender, s, v); return true; }
    function transfer(address to, uint256 v) external returns (bool) { _move(msg.sender, to, v); return true; }
    function transferFrom(address f, address to, uint256 v) external returns (bool) {
        uint256 a = allowance[f][msg.sender];
        if (a != type(uint256).max) { allowance[f][msg.sender] = a - v; }
        _move(f, to, v); return true;
    }
}

// A plain fixed-supply token: everything is minted once, there is no owner and no way to mint more.
contract LaunchToken is ERC20 {
    address public immutable creator;
    constructor(string memory n, string memory s, uint256 supply, address to, address creator_) {
        require(bytes(n).length > 0 && bytes(n).length <= 40 && bytes(s).length > 0 && bytes(s).length <= 12, "bad name");
        name = n; symbol = s; creator = creator_; _mint(to, supply);
    }
}

// Wrapped PRISM: 1 WPRISM = 1 PRISM, so PRISM can sit in a pool like any token.
contract WPRISM is ERC20 {
    event Deposit(address indexed who, uint256 v);
    event Withdrawal(address indexed who, uint256 v);
    constructor() { name = "Wrapped PRISM"; symbol = "WPRISM"; }
    receive() external payable { deposit(); }
    function deposit() public payable { _mint(msg.sender, msg.value); emit Deposit(msg.sender, msg.value); }
    function withdraw(uint256 v) external { _burn(msg.sender, v); Safe.sendPrism(msg.sender, v); emit Withdrawal(msg.sender, v); }
}

contract PrismPair is ERC20 {
    uint256 public constant MINIMUM_LIQUIDITY = 1000;
    address public immutable factory;
    address public token0;
    address public token1;
    uint112 private reserve0;
    uint112 private reserve1;
    uint32 private blockTimestampLast;
    uint256 private unlocked = 1;
    // Launch fee, always taken in the quote token (PRISM or the pair token): the creator's share, chosen at launch
    // (0 to 500 = 0% to 5%), plus 1% to the PRISM team address fixed at deployment. Plain pools have no fee.
    uint256 public constant TEAM_BPS = 100;
    uint256 public constant MAX_CREATOR_BPS = 500;
    uint256 public creatorBps;
    bool public hasFee;
    address public creator;
    address public quote;
    address public feeTo;
    event Fee(address indexed creator, address indexed feeTo, address token, uint256 toCreator, uint256 toTeam);

    event Mint(address indexed sender, uint256 amount0, uint256 amount1);
    event Burn(address indexed sender, uint256 amount0, uint256 amount1, address indexed to);
    event Swap(address indexed sender, uint256 amount0In, uint256 amount1In, uint256 amount0Out, uint256 amount1Out, address indexed to);
    event Sync(uint112 reserve0, uint112 reserve1);

    modifier lock() { require(unlocked == 1, "locked"); unlocked = 0; _; unlocked = 1; }

    constructor() { factory = msg.sender; name = "PRISM Pool LP"; symbol = "PRISM-LP"; }

    function initialize(address a, address b) external {
        require(msg.sender == factory && token0 == address(0), "forbidden");
        token0 = a; token1 = b;
    }

    function setFee(address creator_, address quote_, address feeTo_, uint256 creatorBps_) external {
        require(msg.sender == factory && !hasFee && (quote_ == token0 || quote_ == token1) && creator_ != address(0) && feeTo_ != address(0) && creatorBps_ <= MAX_CREATOR_BPS, "forbidden");
        hasFee = true; creator = creator_; quote = quote_; feeTo = feeTo_; creatorBps = creatorBps_;
    }
    function feeBps() public view returns (uint256) { return hasFee ? creatorBps + TEAM_BPS : 0; }
    function _payFee(address t, uint256 f) private {
        uint256 c = f * creatorBps / (creatorBps + TEAM_BPS);
        Safe.transfer(t, creator, c); Safe.transfer(t, feeTo, f - c);
        emit Fee(creator, feeTo, t, c, f - c);
    }

    function getReserves() public view returns (uint112, uint112, uint32) { return (reserve0, reserve1, blockTimestampLast); }

    function _update(uint256 b0, uint256 b1) private {
        require(b0 <= type(uint112).max && b1 <= type(uint112).max, "overflow");
        reserve0 = uint112(b0); reserve1 = uint112(b1); blockTimestampLast = uint32(block.timestamp);
        emit Sync(reserve0, reserve1);
    }

    function mint(address to) external lock returns (uint256 liquidity) {
        (uint112 r0, uint112 r1, ) = getReserves();
        uint256 b0 = IERC20(token0).balanceOf(address(this));
        uint256 b1 = IERC20(token1).balanceOf(address(this));
        uint256 a0 = b0 - r0; uint256 a1 = b1 - r1;
        if (totalSupply == 0) {
            liquidity = sqrt(a0 * a1) - MINIMUM_LIQUIDITY;
            _mint(address(0xdead), MINIMUM_LIQUIDITY); // locked forever so the pool can never be emptied to zero
        } else {
            uint256 l0 = a0 * totalSupply / r0; uint256 l1 = a1 * totalSupply / r1;
            liquidity = l0 < l1 ? l0 : l1;
        }
        require(liquidity > 0, "not enough liquidity");
        _mint(to, liquidity);
        _update(b0, b1);
        emit Mint(msg.sender, a0, a1);
    }

    function burn(address to) external lock returns (uint256 a0, uint256 a1) {
        address t0 = token0; address t1 = token1;
        uint256 b0 = IERC20(t0).balanceOf(address(this));
        uint256 b1 = IERC20(t1).balanceOf(address(this));
        uint256 liq = balanceOf[address(this)];
        a0 = liq * b0 / totalSupply; a1 = liq * b1 / totalSupply;
        require(a0 > 0 && a1 > 0, "not enough burned");
        _burn(address(this), liq);
        Safe.transfer(t0, to, a0); Safe.transfer(t1, to, a1);
        _update(IERC20(t0).balanceOf(address(this)), IERC20(t1).balanceOf(address(this)));
        emit Burn(msg.sender, a0, a1, to);
    }

    function swap(uint256 out0, uint256 out1, address to) external lock {
        require(out0 > 0 || out1 > 0, "no output");
        (uint112 r0, uint112 r1, ) = getReserves();
        address t0 = token0; address t1 = token1;
        bool q0 = hasFee && quote == t0; bool q1 = hasFee && quote == t1; uint256 FEE_BPS = feeBps();
        // selling into the quote token: the fee comes on top of what the trader receives
        uint256 f0 = q0 && out0 > 0 ? (out0 * FEE_BPS + (10000 - FEE_BPS) - 1) / (10000 - FEE_BPS) : 0;
        uint256 f1 = q1 && out1 > 0 ? (out1 * FEE_BPS + (10000 - FEE_BPS) - 1) / (10000 - FEE_BPS) : 0;
        require(out0 + f0 < r0 && out1 + f1 < r1, "not enough in pool");
        require(to != t0 && to != t1, "bad to");
        if (out0 > 0) Safe.transfer(t0, to, out0);
        if (out1 > 0) Safe.transfer(t1, to, out1);
        uint256 b0 = IERC20(t0).balanceOf(address(this));
        uint256 b1 = IERC20(t1).balanceOf(address(this));
        uint256 in0 = b0 > r0 - out0 ? b0 - (r0 - out0) : 0;
        uint256 in1 = b1 > r1 - out1 ? b1 - (r1 - out1) : 0;
        require(in0 > 0 || in1 > 0, "no input");
        // buying with the quote token: the fee comes out of what the trader pays in
        uint256 g0 = q0 ? in0 * FEE_BPS / 10000 : 0;
        uint256 g1 = q1 ? in1 * FEE_BPS / 10000 : 0;
        if (f0 + g0 > 0) _payFee(t0, f0 + g0);
        if (f1 + g1 > 0) _payFee(t1, f1 + g1);
        b0 -= f0 + g0; b1 -= f1 + g1; in0 -= g0; in1 -= g1;
        uint256 adj0 = b0 * 1000 - in0 * 3; uint256 adj1 = b1 * 1000 - in1 * 3;
        require(adj0 * adj1 >= uint256(r0) * uint256(r1) * 1e6, "K");
        _update(b0, b1);
        emit Swap(msg.sender, in0, in1, out0, out1, to);
    }

    function skim(address to) external lock {
        Safe.transfer(token0, to, IERC20(token0).balanceOf(address(this)) - reserve0);
        Safe.transfer(token1, to, IERC20(token1).balanceOf(address(this)) - reserve1);
    }
    function sync() external lock { _update(IERC20(token0).balanceOf(address(this)), IERC20(token1).balanceOf(address(this))); }

    function sqrt(uint256 y) internal pure returns (uint256 z) {
        if (y > 3) { z = y; uint256 x = y / 2 + 1; while (x < z) { z = x; x = (y / x + x) / 2; } } else if (y != 0) { z = 1; }
    }
}

contract PrismFactory {
    address public immutable feeTo;     // the PRISM team's 1%, fixed forever at deployment
    address public immutable deployer;
    address public launcher;            // the Launchpad, set once
    constructor(address feeTo_) { require(feeTo_ != address(0), "feeTo"); feeTo = feeTo_; deployer = msg.sender; }
    function setLauncher(address l) external { require(msg.sender == deployer && launcher == address(0) && l != address(0), "forbidden"); launcher = l; }
    mapping(address => mapping(address => address)) public getPair;
    address[] public allPairs;
    event PairCreated(address indexed token0, address indexed token1, address pair, uint256 index);

    function allPairsLength() external view returns (uint256) { return allPairs.length; }
    function pairCodeHash() external pure returns (bytes32) { return keccak256(type(PrismPair).creationCode); }

    function createLaunchPair(address token, address quote, address creator, uint256 creatorBps) external returns (address pair) {
        require(msg.sender == launcher, "only launchpad");
        pair = _create(token, quote);
        PrismPair(pair).setFee(creator, quote, feeTo, creatorBps);
    }
    function createPair(address a, address b) external returns (address pair) { pair = _create(a, b); }
    function _create(address a, address b) internal returns (address pair) {
        require(a != b, "same token");
        (address t0, address t1) = a < b ? (a, b) : (b, a);
        require(t0 != address(0), "zero address");
        require(getPair[t0][t1] == address(0), "pair exists");
        pair = address(new PrismPair{salt: keccak256(abi.encodePacked(t0, t1))}());
        PrismPair(pair).initialize(t0, t1);
        getPair[t0][t1] = pair; getPair[t1][t0] = pair;
        allPairs.push(pair);
        emit PairCreated(t0, t1, pair, allPairs.length);
    }
}

// The router does the maths and moves tokens; it never holds funds between transactions.
// "PRISM" in function names means native PRISM, wrapped to WPRISM on the way in and unwrapped on the way out.
contract PrismRouter {
    address public immutable factory;
    address payable public immutable WPRISM_;

    modifier ensure(uint256 deadline) { require(deadline >= block.timestamp, "expired"); _; }

    constructor(address f, address payable w) { factory = f; WPRISM_ = w; }
    receive() external payable { require(msg.sender == WPRISM_, "only WPRISM"); }

    function sortTokens(address a, address b) public pure returns (address, address) { return a < b ? (a, b) : (b, a); }
    function pairFor(address a, address b) public view returns (address) { return PrismFactory(factory).getPair(a, b); }

    function getReserves(address a, address b) public view returns (uint256 ra, uint256 rb) {
        address p = pairFor(a, b); require(p != address(0), "no pool");
        (uint112 r0, uint112 r1, ) = PrismPair(p).getReserves();
        (address t0, ) = sortTokens(a, b);
        (ra, rb) = a == t0 ? (uint256(r0), uint256(r1)) : (uint256(r1), uint256(r0));
    }

    function quote(uint256 amountA, uint256 ra, uint256 rb) public pure returns (uint256) { require(amountA > 0 && ra > 0 && rb > 0, "bad quote"); return amountA * rb / ra; }

    function getAmountOut(uint256 amountIn, uint256 rIn, uint256 rOut) public pure returns (uint256) {
        require(amountIn > 0 && rIn > 0 && rOut > 0, "bad amount");
        uint256 inFee = amountIn * 997;
        return inFee * rOut / (rIn * 1000 + inFee);
    }

    function getAmountsOut(uint256 amountIn, address[] memory path) public view returns (uint256[] memory amounts) {
        require(path.length >= 2, "bad path");
        amounts = new uint256[](path.length); amounts[0] = amountIn;
        for (uint256 i; i < path.length - 1; i++) {
            (uint256 rIn, uint256 rOut) = getReserves(path[i], path[i + 1]);
            PrismPair p = PrismPair(pairFor(path[i], path[i + 1]));
            uint256 a = amounts[i]; uint256 fb = p.feeBps(); address q = fb > 0 ? p.quote() : address(0);
            if (fb > 0 && q == path[i]) a -= a * fb / 10000;                // buy: fee comes out of what is paid in
            uint256 out = getAmountOut(a, rIn, rOut);
            if (fb > 0 && q == path[i + 1]) { out = out * (10000 - fb) / 10000; if (out > 0) out -= 1; } // sell: fee on top
            amounts[i + 1] = out;
        }
    }

    // ---- liquidity ----
    function _amounts(address a, address b, uint256 da, uint256 db, uint256 mina, uint256 minb) internal returns (uint256 aa, uint256 ab) {
        if (pairFor(a, b) == address(0)) PrismFactory(factory).createPair(a, b);
        (uint256 ra, uint256 rb) = getReserves(a, b);
        if (ra == 0 && rb == 0) return (da, db);
        uint256 bOpt = quote(da, ra, rb);
        if (bOpt <= db) { require(bOpt >= minb, "B too low"); return (da, bOpt); }
        uint256 aOpt = quote(db, rb, ra); require(aOpt <= da && aOpt >= mina, "A too low");
        return (aOpt, db);
    }

    function addLiquidity(address a, address b, uint256 da, uint256 db, uint256 mina, uint256 minb, address to, uint256 deadline)
        external ensure(deadline) returns (uint256 aa, uint256 ab, uint256 liq) {
        (aa, ab) = _amounts(a, b, da, db, mina, minb);
        address p = pairFor(a, b);
        Safe.transferFrom(a, msg.sender, p, aa); Safe.transferFrom(b, msg.sender, p, ab);
        liq = PrismPair(p).mint(to);
    }

    function addLiquidityPRISM(address token, uint256 dt, uint256 mint_, uint256 minp, address to, uint256 deadline)
        external payable ensure(deadline) returns (uint256 at, uint256 ap, uint256 liq) {
        (at, ap) = _amounts(token, WPRISM_, dt, msg.value, mint_, minp);
        address p = pairFor(token, WPRISM_);
        Safe.transferFrom(token, msg.sender, p, at);
        WPRISM(WPRISM_).deposit{value: ap}(); Safe.transfer(WPRISM_, p, ap);
        liq = PrismPair(p).mint(to);
        if (msg.value > ap) Safe.sendPrism(msg.sender, msg.value - ap);
    }

    function removeLiquidity(address a, address b, uint256 liq, uint256 mina, uint256 minb, address to, uint256 deadline)
        public ensure(deadline) returns (uint256 aa, uint256 ab) {
        address p = pairFor(a, b); require(p != address(0), "no pool");
        Safe.transferFrom(p, msg.sender, p, liq);
        (uint256 a0, uint256 a1) = PrismPair(p).burn(to);
        (address t0, ) = sortTokens(a, b);
        (aa, ab) = a == t0 ? (a0, a1) : (a1, a0);
        require(aa >= mina && ab >= minb, "too little out");
    }

    function removeLiquidityPRISM(address token, uint256 liq, uint256 mint_, uint256 minp, address to, uint256 deadline)
        external ensure(deadline) returns (uint256 at, uint256 ap) {
        (at, ap) = removeLiquidity(token, WPRISM_, liq, mint_, minp, address(this), deadline);
        Safe.transfer(token, to, at);
        WPRISM(WPRISM_).withdraw(ap); Safe.sendPrism(to, ap);
    }

    // ---- swaps ----
    function _swap(uint256[] memory amounts, address[] memory path, address to_) internal {
        for (uint256 i; i < path.length - 1; i++) {
            (address input, address output) = (path[i], path[i + 1]);
            (address t0, ) = sortTokens(input, output);
            uint256 out = amounts[i + 1];
            (uint256 o0, uint256 o1) = input == t0 ? (uint256(0), out) : (out, uint256(0));
            address to = i < path.length - 2 ? pairFor(output, path[i + 2]) : to_;
            PrismPair(pairFor(input, output)).swap(o0, o1, to);
        }
    }

    function swapExactTokensForTokens(uint256 amountIn, uint256 minOut, address[] calldata path, address to, uint256 deadline)
        external ensure(deadline) returns (uint256[] memory amounts) {
        amounts = getAmountsOut(amountIn, path);
        require(amounts[amounts.length - 1] >= minOut, "price moved");
        Safe.transferFrom(path[0], msg.sender, pairFor(path[0], path[1]), amounts[0]);
        _swap(amounts, path, to);
    }

    function swapExactPRISMForTokens(uint256 minOut, address[] calldata path, address to, uint256 deadline)
        external payable ensure(deadline) returns (uint256[] memory amounts) {
        require(path[0] == WPRISM_, "path must start with WPRISM");
        amounts = getAmountsOut(msg.value, path);
        require(amounts[amounts.length - 1] >= minOut, "price moved");
        WPRISM(WPRISM_).deposit{value: amounts[0]}();
        Safe.transfer(WPRISM_, pairFor(path[0], path[1]), amounts[0]);
        _swap(amounts, path, to);
    }

    function swapExactTokensForPRISM(uint256 amountIn, uint256 minOut, address[] calldata path, address to, uint256 deadline)
        external ensure(deadline) returns (uint256[] memory amounts) {
        require(path[path.length - 1] == WPRISM_, "path must end with WPRISM");
        amounts = getAmountsOut(amountIn, path);
        require(amounts[amounts.length - 1] >= minOut, "price moved");
        Safe.transferFrom(path[0], msg.sender, pairFor(path[0], path[1]), amounts[0]);
        _swap(amounts, path, address(this));
        uint256 out = amounts[amounts.length - 1];
        WPRISM(WPRISM_).withdraw(out); Safe.sendPrism(to, out);
    }
}

// Fee sharing: holds a launched token's creator fees and splits them between up to 10 wallets by fixed shares.
// Anyone can call distribute(token) to pay everyone out. Nobody can change the wallets or the shares.
contract FeeSplit {
    address[] private to_;
    uint16[] private shares_;
    event Distributed(address indexed token, uint256 amount);
    constructor(address[] memory t, uint16[] memory s) {
        require(t.length >= 2 && t.length <= 10 && t.length == s.length, "2 to 10 wallets");
        uint256 sum;
        for (uint256 i; i < t.length; i++) { require(t[i] != address(0) && s[i] > 0, "bad wallet or share"); for (uint256 j; j < i; j++) require(t[j] != t[i], "duplicate wallet"); sum += s[i]; }
        require(sum == 10000, "shares must add up to 100%");
        to_ = t; shares_ = s;
    }
    function recipients() external view returns (address[] memory, uint16[] memory) { return (to_, shares_); }
    function distribute(address token) external {
        uint256 b = IERC20(token).balanceOf(address(this)); require(b > 0, "nothing to pay");
        uint256 sent; uint256 n = to_.length;
        for (uint256 i; i < n - 1; i++) { uint256 a = b * shares_[i] / 10000; sent += a; if (a > 0) Safe.transfer(token, to_[i], a); }
        Safe.transfer(token, to_[n - 1], b - sent);
        emit Distributed(token, b);
    }
}

// One transaction to launch: make the token, open its pool, add the first liquidity, and lock or burn the LP.
contract PrismLaunchpad {
    address public immutable factory;
    address payable public immutable WPRISM_;
    address public constant DEAD = 0x000000000000000000000000000000000000dEaD;

    struct Launch { address token; address quote; address pair; address creator; uint64 time; }
    struct Lock { address pair; address owner; uint256 amount; uint64 unlockAt; bool withdrawn; }
    Launch[] public launches;
    Lock[] public locks;
    mapping(address => uint256) public launchOf; // token => index + 1
    mapping(address => address) public feeReceiverOf; // token => wallet or FeeSplit that gets the creator fee

    event Launched(uint256 indexed id, address indexed token, address indexed creator, address quote, address pair, uint256 supply, uint256 tokensInPool, uint256 quoteInPool, uint256 liquidity, uint256 creatorFeeBps);
    event Locked(uint256 indexed lockId, address indexed pair, address indexed owner, uint256 amount, uint64 unlockAt);
    event Unlocked(uint256 indexed lockId, address indexed owner, uint256 amount);

    constructor(address f, address payable w) { factory = f; WPRISM_ = w; }

    function launchesLength() external view returns (uint256) { return launches.length; }
    function locksLength() external view returns (uint256) { return locks.length; }

    // lockDays: 0 = LP goes to the creator, 1..3650 = LP locked here for that many days, type(uint32).max = LP burned forever.
    // creatorBps: the creator's own share of every trade, 0..500 (0%..5%), on top of the PRISM team's fixed 1%.
    // feeTo/feeShares: who gets the creator fee. Empty = the creator. One wallet = all of it (for example a community
    // multi-sig). 2 to 10 wallets = split by shares in basis points that add up to 10000, through a FeeSplit contract.
    function launchWithPRISM(string calldata n, string calldata s, uint256 supply, uint256 tokensToPool, uint32 lockDays, uint16 creatorBps, address[] calldata feeTo, uint16[] calldata feeShares)
        external payable returns (address token, address pair) {
        require(msg.value > 0, "send PRISM for the pool");
        token = _make(n, s, supply, tokensToPool);
        WPRISM(WPRISM_).deposit{value: msg.value}();
        pair = _pool(token, WPRISM_, tokensToPool, msg.value, supply, lockDays, creatorBps, _receiver(feeTo, feeShares));
    }

    // Pair with any token on PRISM Chain. Approve exactly quoteAmount of the quote token to this contract first.
    function launchWithToken(string calldata n, string calldata s, uint256 supply, uint256 tokensToPool, address quoteToken, uint256 quoteAmount, uint32 lockDays, uint16 creatorBps, address[] calldata feeTo, uint16[] calldata feeShares)
        external returns (address token, address pair) {
        require(quoteAmount > 0 && quoteToken != address(0), "bad quote");
        token = _make(n, s, supply, tokensToPool);
        Safe.transferFrom(quoteToken, msg.sender, address(this), quoteAmount);
        pair = _pool(token, quoteToken, tokensToPool, quoteAmount, supply, lockDays, creatorBps, _receiver(feeTo, feeShares));
    }

    function _make(string calldata n, string calldata s, uint256 supply, uint256 tokensToPool) internal returns (address) {
        require(supply > 0 && supply <= 1e36, "bad supply");
        require(tokensToPool > 0 && tokensToPool <= supply, "bad pool amount");
        LaunchToken t = new LaunchToken(n, s, supply, address(this), msg.sender);
        if (supply > tokensToPool) Safe.transfer(address(t), msg.sender, supply - tokensToPool);
        return address(t);
    }

    function _receiver(address[] calldata t, uint16[] calldata sh) internal returns (address) {
        require(t.length == sh.length, "wallets and shares differ");
        if (t.length == 0) return msg.sender;
        if (t.length == 1) { require(t[0] != address(0) && sh[0] == 10000, "one wallet takes 100%"); return t[0]; }
        return address(new FeeSplit(t, sh));
    }

    function _pool(address token, address quote, uint256 tAmt, uint256 qAmt, uint256 supply, uint32 lockDays, uint16 creatorBps, address rcv) internal returns (address pair) {
        require(creatorBps <= 500, "creator fee max 5%");
        require(lockDays == 0 || lockDays <= 3650 || lockDays == type(uint32).max, "bad lock");
        pair = PrismFactory(factory).createLaunchPair(token, quote, rcv, creatorBps);
        feeReceiverOf[token] = rcv;
        Safe.transfer(token, pair, tAmt); Safe.transfer(quote, pair, qAmt);
        uint256 liq;
        if (lockDays == 0) {
            liq = PrismPair(pair).mint(msg.sender);
        } else if (lockDays == type(uint32).max) {
            liq = PrismPair(pair).mint(DEAD);
        } else {
            liq = PrismPair(pair).mint(address(this));
            uint64 at = uint64(block.timestamp + uint256(lockDays) * 1 days);
            locks.push(Lock(pair, msg.sender, liq, at, false));
            emit Locked(locks.length - 1, pair, msg.sender, liq, at);
        }
        launches.push(Launch(token, quote, pair, msg.sender, uint64(block.timestamp)));
        launchOf[token] = launches.length;
        emit Launched(launches.length - 1, token, msg.sender, quote, pair, supply, tAmt, qAmt, liq, creatorBps);
    }

    function unlock(uint256 id) external {
        Lock storage l = locks[id];
        require(msg.sender == l.owner, "not yours");
        require(!l.withdrawn, "already withdrawn");
        require(block.timestamp >= l.unlockAt, "still locked");
        l.withdrawn = true;
        Safe.transfer(l.pair, l.owner, l.amount);
        emit Unlocked(id, l.owner, l.amount);
    }
}
