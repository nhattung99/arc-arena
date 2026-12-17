// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @title QuestPoolEscrow
/// @notice Simulated-quest trust model: quest completion is gated only by the frontend,
/// not verified on-chain. Any wallet can bypass the frontend and claim each quest daily.
/// The owner can withdraw at any time, including while paused. Tokens sent directly
/// to the contract count toward the pool.
/// @dev Intended for Arc Testnet (chain ID 5042002) with constructor-supplied,
/// standard six-decimal USDC. Neither the chain nor token identity is enforced.
contract QuestPoolEscrow is Ownable2Step, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    error ZeroAddress();
    error ZeroAmount();
    error UnknownQuest(uint8 questId);
    error AlreadyClaimed(address player, uint8 questId, uint256 day);
    error InsufficientPool(uint256 available, uint256 required);
    error RenounceDisabled();

    event Claimed(address indexed player, uint8 indexed questId, uint256 amount, uint256 day);
    event Funded(address indexed funder, uint256 amount, uint256 newPoolBalance);
    event Withdrawn(address indexed to, uint256 amount, uint256 remainingPoolBalance);

    IERC20 public immutable usdc;

    uint8 public constant QUEST_CHECKIN = 0;
    uint8 public constant QUEST_QUIZ = 1;
    uint8 public constant QUEST_BATTLE = 2;
    uint8 public constant QUEST_TRIPLE = 3;
    uint8 public constant QUEST_COUNT = 4;

    uint256 public constant REWARD_CHECKIN = 50_000;
    uint256 public constant REWARD_QUIZ = 100_000;
    uint256 public constant REWARD_BATTLE = 150_000;
    uint256 public constant REWARD_TRIPLE = 200_000;

    mapping(address => mapping(uint256 => uint8)) private _claimedMask;

    /// @notice Creates a pool for the supplied six-decimal USDC token and owner.
    /// @param usdc_ Nonzero USDC ERC-20 address; no token address is hardcoded.
    /// @param initialOwner Nonzero initial owner, responsible for funding the pool.
    constructor(address usdc_, address initialOwner) Ownable(_requireNonZero(initialOwner)) {
        usdc = IERC20(_requireNonZero(usdc_));
    }

    /// @notice Returns the fixed reward in six-decimal USDC base units.
    /// @param questId Check-in (0), quiz (1), monster hunt (2), or triple victory (3).
    /// @return The reward amount; unknown quest IDs revert.
    function rewardOf(uint8 questId) public pure returns (uint256) {
        if (questId == QUEST_CHECKIN) return REWARD_CHECKIN;
        if (questId == QUEST_QUIZ) return REWARD_QUIZ;
        if (questId == QUEST_BATTLE) return REWARD_BATTLE;
        if (questId == QUEST_TRIPLE) return REWARD_TRIPLE;
        revert UnknownQuest(questId);
    }

    /// @notice Returns the current UTC day number since the Unix epoch.
    function currentDay() public view returns (uint256) {
        return block.timestamp / 1 days;
    }

    /// @notice Claims a quest reward once per wallet per UTC day while unpaused.
    /// @dev Completion is not verified: frontend gating can be bypassed by callers.
    /// @param questId The quest whose fixed reward is requested.
    function claim(uint8 questId) external nonReentrant whenNotPaused {
        uint256 amount = rewardOf(questId);
        uint256 day = currentDay();
        uint8 bit = uint8(1 << questId);
        uint8 mask = _claimedMask[msg.sender][day];
        if ((mask & bit) != 0) revert AlreadyClaimed(msg.sender, questId, day);

        uint256 available = usdc.balanceOf(address(this));
        if (available < amount) revert InsufficientPool(available, amount);

        _claimedMask[msg.sender][day] = mask | bit;
        usdc.safeTransfer(msg.sender, amount);
        emit Claimed(msg.sender, questId, amount, day);
    }

    /// @notice Returns whether a player has claimed the given quest today.
    /// @param player The wallet to query.
    /// @param questId A valid quest ID; unknown IDs revert.
    function hasClaimedToday(address player, uint8 questId) external view returns (bool) {
        if (questId >= QUEST_COUNT) revert UnknownQuest(questId);
        return (_claimedMask[player][currentDay()] & uint8(1 << questId)) != 0;
    }

    /// @notice Returns today's claimed-quest bitmask for a player (bits 0 through 3).
    /// @param player The wallet to query.
    function claimedMaskToday(address player) external view returns (uint8) {
        return _claimedMask[player][currentDay()];
    }

    /// @notice Adds USDC from the owner while unpaused; prior allowance is required.
    /// @param amount Positive amount in six-decimal USDC base units.
    function fund(uint256 amount) external onlyOwner nonReentrant whenNotPaused {
        if (amount == 0) revert ZeroAmount();
        usdc.safeTransferFrom(msg.sender, address(this), amount);
        emit Funded(msg.sender, amount, usdc.balanceOf(address(this)));
    }

    /// @notice Returns the entire USDC balance, including tokens sent directly.
    function poolBalance() external view returns (uint256) {
        return usdc.balanceOf(address(this));
    }

    /// @notice Withdraws USDC as owner, including while paused.
    /// @param to Nonzero recipient address.
    /// @param amount Positive amount not exceeding the pool balance.
    function withdraw(address to, uint256 amount) external onlyOwner nonReentrant {
        _requireNonZero(to);
        if (amount == 0) revert ZeroAmount();
        uint256 available = usdc.balanceOf(address(this));
        if (amount > available) revert InsufficientPool(available, amount);
        usdc.safeTransfer(to, amount);
        emit Withdrawn(to, amount, usdc.balanceOf(address(this)));
    }

    /// @notice Withdraws the entire nonempty USDC pool as owner, even while paused.
    /// @param to Nonzero recipient address.
    function withdrawAll(address to) external onlyOwner nonReentrant {
        _requireNonZero(to);
        uint256 amount = usdc.balanceOf(address(this));
        if (amount == 0) revert ZeroAmount();
        usdc.safeTransfer(to, amount);
        emit Withdrawn(to, amount, usdc.balanceOf(address(this)));
    }

    /// @notice Pauses claims and owner funding; withdrawals remain available.
    function pause() external onlyOwner {
        _pause();
    }

    /// @notice Resumes claims and owner funding.
    function unpause() external onlyOwner {
        _unpause();
    }

    /// @notice Always reverts for the owner to prevent orphaning the pool.
    function renounceOwnership() public view override onlyOwner {
        revert RenounceDisabled();
    }

    function _requireNonZero(address account) private pure returns (address) {
        if (account == address(0)) revert ZeroAddress();
        return account;
    }
}
