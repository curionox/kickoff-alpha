// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Hackathon MVP prediction market for X Layer demos.
/// @dev Uses native OKB for demo stakes to keep deployment dependency-free.
contract KickoffAlphaMarket {
    enum Outcome {
        Unresolved,
        Yes,
        No
    }

    string public question;
    address public immutable oracle;
    uint256 public immutable closeTime;
    Outcome public outcome;
    uint256 public totalYes;
    uint256 public totalNo;

    mapping(address => uint256) public yesShares;
    mapping(address => uint256) public noShares;
    mapping(address => bool) public claimed;

    event Bought(address indexed trader, bool indexed yesSide, uint256 amount);
    event Resolved(Outcome outcome);
    event Claimed(address indexed trader, uint256 payout);

    constructor(string memory marketQuestion, uint256 marketCloseTime, address marketOracle) {
        question = marketQuestion;
        closeTime = marketCloseTime;
        oracle = marketOracle;
    }

    function buyYes() external payable {
        _buy(true);
    }

    function buyNo() external payable {
        _buy(false);
    }

    function resolve(Outcome finalOutcome) external {
        require(msg.sender == oracle, "ONLY_ORACLE");
        require(outcome == Outcome.Unresolved, "ALREADY_RESOLVED");
        require(finalOutcome == Outcome.Yes || finalOutcome == Outcome.No, "BAD_OUTCOME");
        outcome = finalOutcome;
        emit Resolved(finalOutcome);
    }

    function claim() external {
        require(outcome != Outcome.Unresolved, "NOT_RESOLVED");
        require(!claimed[msg.sender], "CLAIMED");

        uint256 winningShares = outcome == Outcome.Yes ? yesShares[msg.sender] : noShares[msg.sender];
        require(winningShares > 0, "NO_WINNING_SHARES");

        uint256 winningTotal = outcome == Outcome.Yes ? totalYes : totalNo;
        uint256 payout = (address(this).balance * winningShares) / winningTotal;
        claimed[msg.sender] = true;

        (bool ok, ) = msg.sender.call{value: payout}("");
        require(ok, "TRANSFER_FAILED");
        emit Claimed(msg.sender, payout);
    }

    function _buy(bool yesSide) private {
        require(block.timestamp < closeTime, "MARKET_CLOSED");
        require(outcome == Outcome.Unresolved, "RESOLVED");
        require(msg.value > 0, "ZERO_STAKE");

        if (yesSide) {
            yesShares[msg.sender] += msg.value;
            totalYes += msg.value;
        } else {
            noShares[msg.sender] += msg.value;
            totalNo += msg.value;
        }

        emit Bought(msg.sender, yesSide, msg.value);
    }
}

contract KickoffAlphaFactory {
    address public immutable oracle;
    address[] public markets;

    event MarketCreated(address indexed market, string question, uint256 closeTime);

    constructor(address factoryOracle) {
        oracle = factoryOracle;
    }

    function createMarket(string calldata question, uint256 closeTime) external returns (address market) {
        market = address(new KickoffAlphaMarket(question, closeTime, oracle));
        markets.push(market);
        emit MarketCreated(market, question, closeTime);
    }

    function marketCount() external view returns (uint256) {
        return markets.length;
    }
}
