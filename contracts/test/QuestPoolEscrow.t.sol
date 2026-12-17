// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {QuestPoolEscrow} from "../QuestPoolEscrow.sol";

/// @dev 6-decimal mock USDC with open mint.
contract MockUSDC is ERC20 {
    constructor() ERC20("Mock USDC", "mUSDC") {}

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

/// @dev Malicious token. When the escrow moves it (transfer / transferFrom), it calls back into
/// the escrow. It is also made the escrow OWNER so owner-gated callbacks (withdraw/fund) get past
/// `onlyOwner` and can only be stopped by the reentrancy guard.
/// mode: 0 none, 1 claim(0), 2 withdraw(self,1), 3 withdrawAll(self), 4 fund(1)
contract ReentrantToken is ERC20 {
    address public target;
    uint8 public mode;
    bool public bubble; // if true, the callback failure reverts the whole outer call
    bool internal inHook;
    bool public hookRan;
    bool public hookOk;
    bytes public hookRet;

    constructor() ERC20("Evil", "EVIL") {}

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    function configure(address target_, uint8 mode_, bool bubble_) external {
        target = target_;
        mode = mode_;
        bubble = bubble_;
        _approve(address(this), target_, type(uint256).max);
    }

    /// @dev Lets the test act as this token (the escrow owner).
    function ownerExec(bytes calldata data) external {
        (bool ok, bytes memory r) = target.call(data);
        if (!ok) {
            assembly {
                revert(add(r, 32), mload(r))
            }
        }
    }

    function transfer(address to, uint256 amount) public override returns (bool) {
        bool r = super.transfer(to, amount);
        _hook();
        return r;
    }

    function transferFrom(address from, address to, uint256 amount) public override returns (bool) {
        bool r = super.transferFrom(from, to, amount);
        _hook();
        return r;
    }

    function _hook() internal {
        if (mode == 0 || inHook || msg.sender != target) return;
        inHook = true;
        bytes memory data;
        if (mode == 1) data = abi.encodeCall(QuestPoolEscrow.claim, (uint8(0)));
        else if (mode == 2) data = abi.encodeCall(QuestPoolEscrow.withdraw, (address(this), 1));
        else if (mode == 3) data = abi.encodeCall(QuestPoolEscrow.withdrawAll, (address(this)));
        else data = abi.encodeCall(QuestPoolEscrow.fund, (1));
        (bool ok, bytes memory r) = target.call(data);
        hookRan = true;
        hookOk = ok;
        hookRet = r;
        inHook = false;
        if (bubble && !ok) {
            assembly {
                revert(add(r, 32), mload(r))
            }
        }
    }
}

abstract contract QuestPoolEscrowBase is Test {
    MockUSDC internal usdc;
    QuestPoolEscrow internal escrow;

    address internal owner = makeAddr("owner");
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");
    address internal carol = makeAddr("carol");

    uint256 internal constant START = 1_700_000_000;

    function setUp() public virtual {
        vm.warp(START);
        usdc = new MockUSDC();
        escrow = new QuestPoolEscrow(address(usdc), owner);
    }

    function _fund(uint256 amount) internal {
        usdc.mint(owner, amount);
        vm.startPrank(owner);
        usdc.approve(address(escrow), amount);
        escrow.fund(amount);
        vm.stopPrank();
    }

    function _claimCheck(address player, uint8 q, uint256 expected) internal {
        uint256 day = escrow.currentDay();
        uint256 pBefore = usdc.balanceOf(player);
        uint256 eBefore = usdc.balanceOf(address(escrow));
        vm.expectEmit(true, true, false, true, address(escrow));
        emit QuestPoolEscrow.Claimed(player, q, expected, day);
        vm.prank(player);
        escrow.claim(q);
        assertEq(usdc.balanceOf(player), pBefore + expected);
        assertEq(usdc.balanceOf(address(escrow)), eBefore - expected);
        assertEq(escrow.poolBalance(), eBefore - expected);
        assertTrue(escrow.hasClaimedToday(player, q));
    }

    function _notOwner(address caller) internal pure returns (bytes memory) {
        return abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, caller);
    }
}

contract QuestPoolEscrowTest is QuestPoolEscrowBase {
    // ---------------------------------------------------------------- constructor
    function test_Constructor_SetsState() public view {
        assertEq(address(escrow.usdc()), address(usdc));
        assertEq(escrow.owner(), owner);
        assertFalse(escrow.paused());
        assertEq(escrow.poolBalance(), 0);
        assertEq(escrow.pendingOwner(), address(0));
    }

    function test_Constructor_ZeroUsdcReverts() public {
        vm.expectRevert(QuestPoolEscrow.ZeroAddress.selector);
        new QuestPoolEscrow(address(0), owner);
    }

    function test_Constructor_ZeroOwnerReverts() public {
        vm.expectRevert(QuestPoolEscrow.ZeroAddress.selector);
        new QuestPoolEscrow(address(usdc), address(0));
    }

    function test_Constructor_BothZeroReverts() public {
        vm.expectRevert(QuestPoolEscrow.ZeroAddress.selector);
        new QuestPoolEscrow(address(0), address(0));
    }

    // ---------------------------------------------------------------- fund
    function test_Fund_OwnerFundsAndEmits() public {
        usdc.mint(owner, 1_000_000);
        vm.prank(owner);
        usdc.approve(address(escrow), 1_000_000);

        vm.expectEmit(true, false, false, true, address(escrow));
        emit QuestPoolEscrow.Funded(owner, 600_000, 600_000);
        vm.prank(owner);
        escrow.fund(600_000);
        assertEq(escrow.poolBalance(), 600_000);
        assertEq(usdc.balanceOf(owner), 400_000);

        vm.expectEmit(true, false, false, true, address(escrow));
        emit QuestPoolEscrow.Funded(owner, 400_000, 1_000_000);
        vm.prank(owner);
        escrow.fund(400_000);
        assertEq(escrow.poolBalance(), 1_000_000);
    }

    function test_Fund_NonOwnerReverts() public {
        usdc.mint(alice, 100);
        vm.startPrank(alice);
        usdc.approve(address(escrow), 100);
        vm.expectRevert(_notOwner(alice));
        escrow.fund(100);
        vm.stopPrank();
    }

    function test_Fund_WithoutApprovalReverts() public {
        usdc.mint(owner, 1_000);
        vm.prank(owner);
        vm.expectRevert(
            abi.encodeWithSelector(IERC20Errors.ERC20InsufficientAllowance.selector, address(escrow), 0, 1_000)
        );
        escrow.fund(1_000);
    }

    function test_Fund_ZeroAmountReverts() public {
        vm.prank(owner);
        vm.expectRevert(QuestPoolEscrow.ZeroAmount.selector);
        escrow.fund(0);
    }

    function test_Fund_BlockedWhilePaused() public {
        usdc.mint(owner, 1_000);
        vm.startPrank(owner);
        usdc.approve(address(escrow), 1_000);
        escrow.pause();
        vm.expectRevert(Pausable.EnforcedPause.selector);
        escrow.fund(1_000);
        vm.stopPrank();
        assertEq(escrow.poolBalance(), 0);
    }

    function test_PoolBalance_CountsDirectTransfers() public {
        _fund(100_000);
        usdc.mint(address(escrow), 5);
        assertEq(escrow.poolBalance(), 100_005);
    }

    // ---------------------------------------------------------------- claim rewards
    function test_RewardOf_Amounts() public view {
        assertEq(escrow.rewardOf(0), 50_000);
        assertEq(escrow.rewardOf(1), 100_000);
        assertEq(escrow.rewardOf(2), 150_000);
        assertEq(escrow.rewardOf(3), 200_000);
    }

    function test_Claim_CheckIn_50k() public {
        _fund(1_000_000);
        _claimCheck(alice, 0, 50_000);
    }

    function test_Claim_Quiz_100k() public {
        _fund(1_000_000);
        _claimCheck(alice, 1, 100_000);
    }

    function test_Claim_Battle_150k() public {
        _fund(1_000_000);
        _claimCheck(alice, 2, 150_000);
    }

    function test_Claim_Triple_200k() public {
        _fund(1_000_000);
        _claimCheck(alice, 3, 200_000);
    }

    function test_Claim_AllFourSameDay() public {
        _fund(1_000_000);
        _claimCheck(alice, 0, 50_000);
        _claimCheck(alice, 1, 100_000);
        _claimCheck(alice, 2, 150_000);
        _claimCheck(alice, 3, 200_000);
        assertEq(usdc.balanceOf(alice), 500_000);
        assertEq(escrow.claimedMaskToday(alice), 15);
        assertEq(escrow.poolBalance(), 500_000);
    }

    function test_Claim_DoubleClaimSameDayReverts() public {
        _fund(1_000_000);
        _claimCheck(alice, 1, 100_000);
        uint256 day = escrow.currentDay();
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(QuestPoolEscrow.AlreadyClaimed.selector, alice, uint8(1), day));
        escrow.claim(1);
        assertEq(usdc.balanceOf(alice), 100_000);
    }

    function test_Claim_DoubleClaimLaterSameDayReverts() public {
        _fund(1_000_000);
        _claimCheck(alice, 0, 50_000);
        skip(1 hours);
        vm.prank(alice);
        vm.expectRevert();
        escrow.claim(0);
    }

    function test_Claim_SameQuestDifferentWalletAllowed() public {
        _fund(1_000_000);
        _claimCheck(alice, 2, 150_000);
        _claimCheck(bob, 2, 150_000);
        assertFalse(escrow.hasClaimedToday(carol, 2));
    }

    function test_Claim_NextDayAllowedAgain() public {
        _fund(1_000_000);
        _claimCheck(alice, 0, 50_000);
        vm.warp(block.timestamp + 1 days);
        assertFalse(escrow.hasClaimedToday(alice, 0));
        assertEq(escrow.claimedMaskToday(alice), 0);
        _claimCheck(alice, 0, 50_000);
        assertEq(usdc.balanceOf(alice), 100_000);
    }

    function test_Claim_DayBoundaryExact() public {
        _fund(1_000_000);
        uint256 nextMidnight = (START / 1 days + 1) * 1 days;
        vm.warp(nextMidnight - 1);
        _claimCheck(alice, 0, 50_000);
        vm.warp(nextMidnight - 1);
        vm.prank(alice);
        vm.expectRevert();
        escrow.claim(0);
        vm.warp(nextMidnight);
        _claimCheck(alice, 0, 50_000);
    }

    function test_Claim_UnknownQuestReverts() public {
        _fund(1_000_000);
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(QuestPoolEscrow.UnknownQuest.selector, uint8(4)));
        escrow.claim(4);
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(QuestPoolEscrow.UnknownQuest.selector, uint8(255)));
        escrow.claim(255);
    }

    function test_RewardOf_UnknownQuestReverts() public {
        vm.expectRevert(abi.encodeWithSelector(QuestPoolEscrow.UnknownQuest.selector, uint8(4)));
        escrow.rewardOf(4);
        vm.expectRevert(abi.encodeWithSelector(QuestPoolEscrow.UnknownQuest.selector, uint8(255)));
        escrow.rewardOf(255);
    }

    function test_HasClaimedToday_UnknownQuestReverts() public {
        vm.expectRevert(abi.encodeWithSelector(QuestPoolEscrow.UnknownQuest.selector, uint8(4)));
        escrow.hasClaimedToday(alice, 4);
        vm.expectRevert(abi.encodeWithSelector(QuestPoolEscrow.UnknownQuest.selector, uint8(255)));
        escrow.hasClaimedToday(alice, 255);
    }

    function test_Views_HasClaimedAndMask() public {
        _fund(1_000_000);
        assertEq(escrow.claimedMaskToday(alice), 0);
        _claimCheck(alice, 0, 50_000);
        _claimCheck(alice, 2, 150_000);
        assertTrue(escrow.hasClaimedToday(alice, 0));
        assertFalse(escrow.hasClaimedToday(alice, 1));
        assertTrue(escrow.hasClaimedToday(alice, 2));
        assertFalse(escrow.hasClaimedToday(alice, 3));
        assertEq(escrow.claimedMaskToday(alice), 5);
        assertEq(escrow.claimedMaskToday(bob), 0);
        assertEq(escrow.currentDay(), START / 1 days);
    }

    function test_Claim_InsufficientPoolReverts_NotMarked() public {
        _fund(40_000);
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(QuestPoolEscrow.InsufficientPool.selector, 40_000, 50_000));
        escrow.claim(0);
        assertFalse(escrow.hasClaimedToday(alice, 0));
        assertEq(escrow.claimedMaskToday(alice), 0);
        assertEq(usdc.balanceOf(alice), 0);
        // top up -> the same quest is still claimable today
        _fund(10_000);
        _claimCheck(alice, 0, 50_000);
    }

    function test_Claim_EmptyPoolReverts() public {
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(QuestPoolEscrow.InsufficientPool.selector, 0, 50_000));
        escrow.claim(0);
    }

    function test_Claim_ExactBalanceDrainsPool() public {
        _fund(200_000);
        _claimCheck(alice, 3, 200_000);
        assertEq(escrow.poolBalance(), 0);
    }

    // ---------------------------------------------------------------- pause
    function test_Pause_BlocksClaim_UnpauseRestores() public {
        _fund(1_000_000);
        vm.expectEmit(false, false, false, true, address(escrow));
        emit Pausable.Paused(owner);
        vm.prank(owner);
        escrow.pause();
        assertTrue(escrow.paused());

        vm.prank(alice);
        vm.expectRevert(Pausable.EnforcedPause.selector);
        escrow.claim(0);

        vm.expectEmit(false, false, false, true, address(escrow));
        emit Pausable.Unpaused(owner);
        vm.prank(owner);
        escrow.unpause();
        assertFalse(escrow.paused());
        _claimCheck(alice, 0, 50_000);
    }

    function test_Pause_OwnerWithdrawStillWorks() public {
        _fund(1_000_000);
        vm.startPrank(owner);
        escrow.pause();
        escrow.withdraw(bob, 300_000);
        assertEq(usdc.balanceOf(bob), 300_000);
        escrow.withdrawAll(carol);
        vm.stopPrank();
        assertEq(usdc.balanceOf(carol), 700_000);
        assertEq(escrow.poolBalance(), 0);
    }

    function test_Pause_UnpauseRestoresFund() public {
        usdc.mint(owner, 10);
        vm.startPrank(owner);
        usdc.approve(address(escrow), 10);
        escrow.pause();
        escrow.unpause();
        escrow.fund(10);
        vm.stopPrank();
        assertEq(escrow.poolBalance(), 10);
    }

    function test_Pause_DoublePauseAndUnpauseWhenRunningRevert() public {
        vm.startPrank(owner);
        vm.expectRevert(Pausable.ExpectedPause.selector);
        escrow.unpause();
        escrow.pause();
        vm.expectRevert(Pausable.EnforcedPause.selector);
        escrow.pause();
        vm.stopPrank();
    }

    // ---------------------------------------------------------------- access control
    function test_OnlyOwner_AllGatedFunctions() public {
        _fund(1_000);
        vm.startPrank(alice);
        vm.expectRevert(_notOwner(alice));
        escrow.pause();
        vm.expectRevert(_notOwner(alice));
        escrow.unpause();
        vm.expectRevert(_notOwner(alice));
        escrow.withdraw(alice, 1);
        vm.expectRevert(_notOwner(alice));
        escrow.withdrawAll(alice);
        vm.expectRevert(_notOwner(alice));
        escrow.fund(1);
        vm.expectRevert(_notOwner(alice));
        escrow.transferOwnership(alice);
        vm.stopPrank();
        assertEq(escrow.poolBalance(), 1_000);
    }

    // ---------------------------------------------------------------- withdraw
    function test_Withdraw_PartialEmits() public {
        _fund(1_000_000);
        vm.expectEmit(true, false, false, true, address(escrow));
        emit QuestPoolEscrow.Withdrawn(bob, 250_000, 750_000);
        vm.prank(owner);
        escrow.withdraw(bob, 250_000);
        assertEq(usdc.balanceOf(bob), 250_000);
        assertEq(escrow.poolBalance(), 750_000);
    }

    function test_Withdraw_FullViaWithdrawAllEmits() public {
        _fund(1_000_000);
        vm.expectEmit(true, false, false, true, address(escrow));
        emit QuestPoolEscrow.Withdrawn(bob, 1_000_000, 0);
        vm.prank(owner);
        escrow.withdrawAll(bob);
        assertEq(usdc.balanceOf(bob), 1_000_000);
        assertEq(escrow.poolBalance(), 0);
    }

    function test_Withdraw_ExactBalanceViaWithdraw() public {
        _fund(500);
        vm.prank(owner);
        escrow.withdraw(bob, 500);
        assertEq(escrow.poolBalance(), 0);
    }

    function test_Withdraw_ZeroAddressReverts() public {
        _fund(1_000);
        vm.startPrank(owner);
        vm.expectRevert(QuestPoolEscrow.ZeroAddress.selector);
        escrow.withdraw(address(0), 1);
        vm.expectRevert(QuestPoolEscrow.ZeroAddress.selector);
        escrow.withdrawAll(address(0));
        vm.stopPrank();
    }

    function test_Withdraw_ZeroAmountReverts() public {
        _fund(1_000);
        vm.prank(owner);
        vm.expectRevert(QuestPoolEscrow.ZeroAmount.selector);
        escrow.withdraw(bob, 0);
    }

    function test_Withdraw_MoreThanBalanceReverts() public {
        _fund(1_000);
        vm.prank(owner);
        vm.expectRevert(abi.encodeWithSelector(QuestPoolEscrow.InsufficientPool.selector, 1_000, 1_001));
        escrow.withdraw(bob, 1_001);
    }

    function test_WithdrawAll_EmptyPoolReverts() public {
        vm.prank(owner);
        vm.expectRevert(QuestPoolEscrow.ZeroAmount.selector);
        escrow.withdrawAll(bob);
    }

    // ---------------------------------------------------------------- ownership
    function test_Ownable2Step_TransferAndAccept() public {
        vm.expectEmit(true, true, false, false, address(escrow));
        emit Ownable2Step.OwnershipTransferStarted(owner, alice);
        vm.prank(owner);
        escrow.transferOwnership(alice);
        assertEq(escrow.owner(), owner);
        assertEq(escrow.pendingOwner(), alice);

        vm.expectEmit(true, true, false, false, address(escrow));
        emit Ownable.OwnershipTransferred(owner, alice);
        vm.prank(alice);
        escrow.acceptOwnership();
        assertEq(escrow.owner(), alice);
        assertEq(escrow.pendingOwner(), address(0));

        vm.prank(owner);
        vm.expectRevert(_notOwner(owner));
        escrow.pause();
        vm.prank(alice);
        escrow.pause();
        assertTrue(escrow.paused());
    }

    function test_Ownable2Step_NonPendingCannotAccept() public {
        vm.prank(owner);
        escrow.transferOwnership(alice);
        vm.prank(bob);
        vm.expectRevert(_notOwner(bob));
        escrow.acceptOwnership();
        assertEq(escrow.owner(), owner);
    }

    function test_RenounceOwnership_Reverts() public {
        vm.prank(owner);
        vm.expectRevert(QuestPoolEscrow.RenounceDisabled.selector);
        escrow.renounceOwnership();
        assertEq(escrow.owner(), owner);

        vm.prank(alice);
        vm.expectRevert(_notOwner(alice));
        escrow.renounceOwnership();
    }

    // ---------------------------------------------------------------- fuzz
    /// Any funded amount followed by a claim sequence keeps accounting consistent.
    function testFuzz_FundThenClaimSequenceAccounting(uint256 funded, uint8 start, uint8 repeats) public {
        funded = bound(funded, 1, 1_000_000);
        repeats = uint8(bound(repeats, 0, 4));
        _fund(funded);
        uint256 expectedPaid;
        uint8 expectedMask;
        for (uint8 i = 0; i < 4 + repeats; i++) {
            uint8 q = uint8((uint256(start) + i) % 4);
            uint256 r = escrow.rewardOf(q);
            uint256 pool = funded - expectedPaid;
            bool already = (expectedMask & (1 << q)) != 0;
            vm.prank(alice);
            if (already) {
                vm.expectRevert();
                escrow.claim(q);
            } else if (pool < r) {
                vm.expectRevert(abi.encodeWithSelector(QuestPoolEscrow.InsufficientPool.selector, pool, r));
                escrow.claim(q);
            } else {
                escrow.claim(q);
                expectedPaid += r;
                expectedMask |= uint8(1 << q);
            }
            assertEq(escrow.claimedMaskToday(alice), expectedMask);
            assertEq(usdc.balanceOf(alice), expectedPaid);
            assertEq(escrow.poolBalance(), funded - expectedPaid);
            assertEq(usdc.balanceOf(alice) + escrow.poolBalance(), funded);
        }
    }

    /// Claims on later days (any offset) always succeed again and emit the new day.
    function testFuzz_WarpAcrossDays(uint256 daysAhead, uint256 secs, uint8 q) public {
        daysAhead = bound(daysAhead, 1, 3650);
        secs = bound(secs, 0, 1 days - 1);
        q = uint8(bound(q, 0, 3));
        uint256 reward = escrow.rewardOf(q);
        _fund(reward * 2);
        _claimCheck(alice, q, reward);

        uint256 target = (START / 1 days + daysAhead) * 1 days + secs;
        vm.warp(target);
        assertFalse(escrow.hasClaimedToday(alice, q));
        _claimCheck(alice, q, reward);
        assertEq(usdc.balanceOf(alice), reward * 2);
        assertEq(escrow.poolBalance(), 0);
    }

    /// Anywhere inside the same UTC day a second claim is rejected.
    function testFuzz_SameDayDoubleClaimReverts(uint256 secs, uint8 q) public {
        secs = bound(secs, 0, 1 days - 1);
        q = uint8(bound(q, 0, 3));
        _fund(1_000_000);
        uint256 dayStart = (START / 1 days) * 1 days;
        vm.warp(dayStart + secs);
        _claimCheck(alice, q, escrow.rewardOf(q));
        vm.warp(dayStart + 1 days - 1);
        vm.prank(alice);
        vm.expectRevert();
        escrow.claim(q);
    }

    function testFuzz_UnknownQuestReverts(uint8 q) public {
        q = uint8(bound(q, 4, 255));
        _fund(1_000_000);
        bytes memory err = abi.encodeWithSelector(QuestPoolEscrow.UnknownQuest.selector, q);
        vm.expectRevert(err);
        escrow.rewardOf(q);
        vm.expectRevert(err);
        escrow.hasClaimedToday(alice, q);
        vm.prank(alice);
        vm.expectRevert(err);
        escrow.claim(q);
    }

    function testFuzz_WithdrawAccounting(uint256 funded, uint256 amount) public {
        funded = bound(funded, 1, type(uint128).max);
        amount = bound(amount, 1, funded);
        _fund(funded);
        vm.prank(owner);
        escrow.withdraw(bob, amount);
        assertEq(usdc.balanceOf(bob), amount);
        assertEq(escrow.poolBalance(), funded - amount);
        vm.prank(owner);
        if (funded == amount) {
            vm.expectRevert(QuestPoolEscrow.ZeroAmount.selector);
            escrow.withdrawAll(carol);
        } else {
            escrow.withdrawAll(carol);
            assertEq(usdc.balanceOf(carol), funded - amount);
        }
        assertEq(escrow.poolBalance(), 0);
    }
}

contract QuestPoolEscrowReentrancyTest is Test {
    ReentrantToken internal token;
    QuestPoolEscrow internal escrow;
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");

    function setUp() public {
        vm.warp(1_700_000_000);
        token = new ReentrantToken();
        // The token itself is the owner, so owner-gated callbacks pass `onlyOwner`
        // and can only be stopped by the reentrancy guard.
        escrow = new QuestPoolEscrow(address(token), address(token));
        token.configure(address(escrow), 0, false);
        token.mint(address(escrow), 1_000_000);
        token.mint(address(token), 1_000_000);
    }

    function _arm(uint8 mode, bool bubble) internal {
        token.configure(address(escrow), mode, bubble);
    }

    function _assertBlocked() internal view {
        assertTrue(token.hookRan(), "hook did not run");
        assertFalse(token.hookOk(), "reentrant call succeeded");
        assertEq(bytes4(token.hookRet()), ReentrancyGuard.ReentrancyGuardReentrantCall.selector);
    }

    function test_Reentrancy_ClaimCannotReenterClaim() public {
        _arm(1, false);
        vm.prank(alice);
        escrow.claim(0);
        _assertBlocked();
        assertEq(token.balanceOf(alice), 50_000);
        assertEq(token.balanceOf(address(token)), 1_000_000); // attacker got nothing
        assertEq(escrow.poolBalance(), 950_000);
        assertEq(escrow.claimedMaskToday(alice), 1);
        assertEq(escrow.claimedMaskToday(address(token)), 0);
    }

    function test_Reentrancy_ClaimReentryBubbledRevertsWholeClaim() public {
        _arm(1, true);
        vm.prank(alice);
        vm.expectRevert(ReentrancyGuard.ReentrancyGuardReentrantCall.selector);
        escrow.claim(0);
        assertEq(token.balanceOf(alice), 0);
        assertEq(escrow.claimedMaskToday(alice), 0);
        assertEq(escrow.poolBalance(), 1_000_000);
    }

    function test_Reentrancy_ClaimCannotReenterWithdraw() public {
        _arm(2, false);
        vm.prank(alice);
        escrow.claim(1);
        _assertBlocked();
        assertEq(token.balanceOf(alice), 100_000);
        assertEq(token.balanceOf(address(token)), 1_000_000);
        assertEq(escrow.poolBalance(), 900_000);
    }

    function test_Reentrancy_ClaimCannotReenterWithdrawAll() public {
        _arm(3, false);
        vm.prank(alice);
        escrow.claim(2);
        _assertBlocked();
        assertEq(token.balanceOf(alice), 150_000);
        assertEq(token.balanceOf(address(token)), 1_000_000);
        assertEq(escrow.poolBalance(), 850_000);
    }

    function test_Reentrancy_ClaimCannotReenterFund() public {
        _arm(4, false);
        vm.prank(alice);
        escrow.claim(3);
        _assertBlocked();
        assertEq(escrow.poolBalance(), 800_000);
    }

    function test_Reentrancy_WithdrawCannotReenterWithdraw() public {
        _arm(2, false);
        token.ownerExec(abi.encodeCall(QuestPoolEscrow.withdraw, (bob, 10_000)));
        _assertBlocked();
        assertEq(token.balanceOf(bob), 10_000);
        assertEq(token.balanceOf(address(token)), 1_000_000);
        assertEq(escrow.poolBalance(), 990_000);
    }

    function test_Reentrancy_WithdrawReentryBubbledReverts() public {
        _arm(2, true);
        vm.expectRevert(ReentrancyGuard.ReentrancyGuardReentrantCall.selector);
        token.ownerExec(abi.encodeCall(QuestPoolEscrow.withdraw, (bob, 10_000)));
        assertEq(token.balanceOf(bob), 0);
        assertEq(escrow.poolBalance(), 1_000_000);
    }

    function test_Reentrancy_WithdrawAllCannotReenterWithdrawAll() public {
        _arm(3, false);
        token.ownerExec(abi.encodeCall(QuestPoolEscrow.withdrawAll, (bob)));
        _assertBlocked();
        assertEq(token.balanceOf(bob), 1_000_000);
        assertEq(escrow.poolBalance(), 0);
    }

    function test_Reentrancy_WithdrawCannotReenterClaim() public {
        _arm(1, false);
        token.ownerExec(abi.encodeCall(QuestPoolEscrow.withdraw, (bob, 10_000)));
        _assertBlocked();
        assertEq(token.balanceOf(address(token)), 1_000_000);
        assertEq(escrow.claimedMaskToday(address(token)), 0);
        assertEq(escrow.poolBalance(), 990_000);
    }

    function test_Reentrancy_FundCannotReenterFund() public {
        _arm(4, false);
        token.ownerExec(abi.encodeCall(QuestPoolEscrow.fund, (100)));
        _assertBlocked();
        assertEq(escrow.poolBalance(), 1_000_100);
        assertEq(token.balanceOf(address(token)), 999_900);
    }
}

/// @dev Bounded action surface for the invariant fuzzer; tracks a ghost pool balance.
contract QuestPoolHandler is Test {
    QuestPoolEscrow public escrow;
    MockUSDC public usdc;
    address public owner;
    address[3] public players;

    uint256 public ghostPool;
    uint256 public ghostPaidToPlayers;

    constructor(QuestPoolEscrow escrow_, MockUSDC usdc_, address owner_) {
        escrow = escrow_;
        usdc = usdc_;
        owner = owner_;
        players[0] = address(0xA11CE);
        players[1] = address(0xB0B);
        players[2] = address(0xCA201);
    }

    function claim(uint256 playerSeed, uint8 questId) external {
        address p = players[playerSeed % 3];
        questId = uint8(bound(questId, 0, 3));
        uint256 r = escrow.rewardOf(questId);
        if (escrow.paused() || escrow.hasClaimedToday(p, questId) || escrow.poolBalance() < r) return;
        vm.prank(p);
        escrow.claim(questId);
        ghostPool -= r;
        ghostPaidToPlayers += r;
    }

    function fund(uint256 amount) external {
        amount = bound(amount, 1, 2_000_000);
        if (escrow.paused()) return;
        usdc.mint(owner, amount);
        vm.startPrank(owner);
        usdc.approve(address(escrow), amount);
        escrow.fund(amount);
        vm.stopPrank();
        ghostPool += amount;
    }

    function donate(uint256 amount) external {
        amount = bound(amount, 1, 1_000_000);
        usdc.mint(address(escrow), amount);
        ghostPool += amount;
    }

    function withdraw(uint256 amount) external {
        uint256 bal = escrow.poolBalance();
        if (bal == 0) return;
        amount = bound(amount, 1, bal);
        vm.prank(owner);
        escrow.withdraw(address(0xD00D), amount);
        ghostPool -= amount;
    }

    function togglePause() external {
        bool isPaused = escrow.paused(); // read first so the prank applies to the owner call
        vm.prank(owner);
        if (isPaused) escrow.unpause();
        else escrow.pause();
    }

    function warpDays(uint256 d) external {
        vm.warp(block.timestamp + bound(d, 0, 3) * 1 days);
    }
}

contract QuestPoolEscrowInvariantTest is Test {
    MockUSDC internal usdc;
    QuestPoolEscrow internal escrow;
    QuestPoolHandler internal handler;
    address internal owner = makeAddr("owner");

    function setUp() public {
        vm.warp(1_700_000_000);
        usdc = new MockUSDC();
        escrow = new QuestPoolEscrow(address(usdc), owner);
        handler = new QuestPoolHandler(escrow, usdc, owner);
        targetContract(address(handler));
    }

    /// Conservation: pool token balance always equals funded + donated - claimed - withdrawn.
    function invariant_PoolBalanceMatchesGhost() public view {
        assertEq(escrow.poolBalance(), handler.ghostPool());
    }

    /// Players hold exactly what claims paid out.
    function invariant_PlayersHoldClaimedTotal() public view {
        uint256 sum;
        for (uint256 i = 0; i < 3; i++) {
            sum += usdc.balanceOf(handler.players(i));
        }
        assertEq(sum, handler.ghostPaidToPlayers());
    }

    /// Owner never changes and the mask only uses quest bits 0..3.
    function invariant_OwnerStableAndMaskBounded() public view {
        assertEq(escrow.owner(), owner);
        for (uint256 i = 0; i < 3; i++) {
            assertLe(escrow.claimedMaskToday(handler.players(i)), 15);
        }
    }
}
