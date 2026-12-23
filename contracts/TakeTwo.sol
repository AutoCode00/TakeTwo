// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title TakeTwo: every hot take deserves a comeback
/// @notice Stores a take with its AI-written counter, and one final vote per wallet.
///         No tokens, no payments.
contract TakeTwo {
    struct Take {
        address author;
        uint8 topic; // 0 Food, 1 Tech, 2 Movies & shows, 3 Life, 4 Web3
        string take;
        string counter;
        uint32 votesTake;
        uint32 votesTwo;
        uint16 reports;
        bool hidden;
        uint64 at;
    }

    uint256 public constant MAX_TAKE = 140; // bytes
    uint256 public constant MAX_COUNTER = 400; // bytes
    uint8 public constant TOPICS = 5;

    Take[] public takes;
    /// @notice 0 = not voted, 1 = Take, 2 = Take Two
    mapping(uint256 => mapping(address => uint8)) public voteOf;
    mapping(uint256 => mapping(address => bool)) public reportedBy;
    mapping(address => uint256[]) private takesBy;
    address public immutable curator;

    event Posted(uint256 indexed id, address indexed author, uint8 topic);
    event Voted(uint256 indexed id, address indexed voter, bool forTwo);
    event Reported(uint256 indexed id, address indexed reporter);
    event Hidden(uint256 indexed id);

    error BadTopic();
    error BadLength();
    error NoSuchTake();
    error OwnTake();
    error AlreadyVoted();
    error AlreadyReported();
    error TakeHidden();
    error NotCurator();

    constructor() {
        curator = msg.sender;
    }

    modifier exists(uint256 id) {
        if (id >= takes.length) revert NoSuchTake();
        _;
    }

    function post(uint8 topic, string calldata take, string calldata counter) external returns (uint256 id) {
        if (topic >= TOPICS) revert BadTopic();
        if (bytes(take).length == 0 || bytes(take).length > MAX_TAKE) revert BadLength();
        if (bytes(counter).length == 0 || bytes(counter).length > MAX_COUNTER) revert BadLength();
        id = takes.length;
        takes.push(Take(msg.sender, topic, take, counter, 0, 0, 0, false, uint64(block.timestamp)));
        takesBy[msg.sender].push(id);
        emit Posted(id, msg.sender, topic);
    }

    function vote(uint256 id, bool forTwo) external exists(id) {
        Take storage t = takes[id];
        if (t.hidden) revert TakeHidden();
        if (t.author == msg.sender) revert OwnTake();
        if (voteOf[id][msg.sender] != 0) revert AlreadyVoted();
        voteOf[id][msg.sender] = forTwo ? 2 : 1;
        if (forTwo) t.votesTwo++;
        else t.votesTake++;
        emit Voted(id, msg.sender, forTwo);
    }

    /// @notice Flags a take for the curator. One report per wallet per take.
    function report(uint256 id) external exists(id) {
        if (reportedBy[id][msg.sender]) revert AlreadyReported();
        reportedBy[id][msg.sender] = true;
        Take storage t = takes[id];
        if (t.reports < type(uint16).max) t.reports++;
        emit Reported(id, msg.sender);
    }

    function hide(uint256 id) external exists(id) {
        if (msg.sender != curator) revert NotCurator();
        takes[id].hidden = true;
        emit Hidden(id);
    }

    function getTake(uint256 id) external view exists(id) returns (Take memory) {
        return takes[id];
    }

    /// @notice Up to `count` takes starting at `from`, oldest first.
    function getTakes(uint256 from, uint256 count) external view returns (Take[] memory page) {
        uint256 len = takes.length;
        if (from >= len) return new Take[](0);
        uint256 n = len - from;
        if (count < n) n = count;
        page = new Take[](n);
        for (uint256 i = 0; i < n; i++) page[i] = takes[from + i];
    }

    /// @notice One wallet's votes for ids [from, from + count): 0 none, 1 Take, 2 Take Two.
    function votesOf(address voter, uint256 from, uint256 count) external view returns (uint8[] memory page) {
        uint256 len = takes.length;
        if (from >= len) return new uint8[](0);
        uint256 n = len - from;
        if (count < n) n = count;
        page = new uint8[](n);
        for (uint256 i = 0; i < n; i++) page[i] = voteOf[from + i][voter];
    }

    function takesOf(address author) external view returns (uint256[] memory) {
        return takesBy[author];
    }

    function total() external view returns (uint256) {
        return takes.length;
    }
}
