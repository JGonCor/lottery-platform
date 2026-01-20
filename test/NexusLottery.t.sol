// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import { NexusLottery } from "../src/contracts/solidity/NexusLottery.sol";
import { RandomNumberGenerator } from "../src/contracts/solidity/RandomNumberGenerator.sol";
import { MockERC20 } from "../src/contracts/solidity/mocks/MockERC20.sol";
import { MockVRFCoordinator } from "../src/contracts/solidity/mocks/MockVRFCoordinator.sol";

// Minimal Foundry-compatible cheatcodes interface (Hardhat 3 solidity test runner is compatible with Foundry).
interface Vm {
    function warp(uint256 newTimestamp) external;
    function startPrank(address msgSender) external;
    function startPrank(address msgSender, address txOrigin) external;
    function stopPrank() external;
    function expectRevert(bytes calldata revertData) external;
}

Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));

contract NexusLotterySolidityTest {
    NexusLottery internal lottery;
    RandomNumberGenerator internal rng;
    MockERC20 internal usdt;
    MockVRFCoordinator internal vrf;

    address internal operator;
    address internal treasury;
    address internal injector;
    address internal user1;
    address internal user2;

    uint256 internal constant TICKET_PRICE = 5 ether; // 5 USDT (18 decimals)
    uint256 internal constant LENGTH_LOTTERY = 4 hours; // used by scripts as baseline

    function setUp() public {
        // Make timestamps deterministic and non-zero
        vm.warp(1_000);

        operator = address(0xBEEF);
        treasury = address(0xCAFE);
        injector = address(0xD00D);
        user1 = address(0x1111);
        user2 = address(0x2222);

        // Deploy mocks
        vrf = new MockVRFCoordinator();
        usdt = new MockERC20();

        // Deploy RNG (VRF v2.5-compatible) and configure minimal params
        rng = new RandomNumberGenerator(address(vrf));
        rng.setKeyHash(bytes32(uint256(1)));
        rng.setSubscriptionId(1);

        // Deploy Lottery
        lottery = new NexusLottery(address(usdt), address(rng));

        // Wire RNG <-> Lottery
        rng.setLotteryAddress(address(lottery));
        lottery.setOperatorAndTreasuryAndInjectorAddresses(operator, treasury, injector);

        // Fund users with USDT and approve spending
        usdt.mint(user1, 1000 ether);
        usdt.mint(user2, 1000 ether);

        vm.startPrank(user1, user1);
        usdt.approve(address(lottery), type(uint256).max);
        vm.stopPrank();

        vm.startPrank(user2, user2);
        usdt.approve(address(lottery), type(uint256).max);
        vm.stopPrank();
    }

    function _startLottery(uint256 endTime) internal {
        uint256[6] memory rewards = [uint256(200), 300, 1000, 1500, 2000, 5000]; // sums to 10_000

        vm.startPrank(operator, operator);
        lottery.startLottery(
            endTime,
            TICKET_PRICE,
            300, // discountDivisor (>= MIN_DISCOUNT_DIVISOR)
            rewards,
            2000 // treasuryFee (20%)
        );
        vm.stopPrank();
    }

    function _fulfillVrf(uint256 requestId, uint256 randomness) internal {
        uint256[] memory words = new uint256[](1);
        words[0] = randomness;
        vrf.fulfillRandomWords(requestId, words);
    }

    function test_BuyTicketsRevertsAfterEndTime() public {
        uint256 endTime = block.timestamp + LENGTH_LOTTERY + 1000;
        _startLottery(endTime);

        vm.warp(endTime + 1);

        uint32[] memory tickets = new uint32[](1);
        tickets[0] = 1000001;

        vm.startPrank(user1, user1);
        vm.expectRevert(bytes("Lottery is over"));
        lottery.buyTickets(1, tickets);
        vm.stopPrank();
    }

    function test_DrawWithZeroTickets() public {
        uint256 endTime = block.timestamp + LENGTH_LOTTERY + 1000;
        _startLottery(endTime);

        vm.warp(endTime + 1);

        vm.startPrank(operator, operator);
        lottery.closeLottery(1);
        vm.stopPrank();

        // CloseLottery makes the first VRF request => requestId = 1
        _fulfillVrf(1, 123456789);

        vm.startPrank(operator, operator);
        lottery.drawFinalNumberAndMakeLotteryClaimable(1, false);
        vm.stopPrank();

        NexusLottery.Lottery memory lot = lottery.viewLottery(1);
        require(lot.status == NexusLottery.Status.Claimable, "Lottery should be claimable");
    }

    function test_PreventDoubleClaiming() public {
        uint256 endTime = block.timestamp + LENGTH_LOTTERY + 1000;
        _startLottery(endTime);

        // Buy a ticket that will be a full match once VRF is fulfilled with 111111 => final 1111111
        uint32[] memory tickets = new uint32[](1);
        tickets[0] = 1111111;

        vm.startPrank(user1, user1);
        lottery.buyTickets(1, tickets);
        vm.stopPrank();

        vm.warp(endTime + 1);

        vm.startPrank(operator, operator);
        lottery.closeLottery(1);
        vm.stopPrank();

        _fulfillVrf(1, 111111);

        vm.startPrank(operator, operator);
        lottery.drawFinalNumberAndMakeLotteryClaimable(1, false);
        vm.stopPrank();

        (uint256[] memory ids, , , ) = lottery.viewUserInfoForLotteryId(user1, 1, 0, 1);
        uint256 ticketId = ids[0];

        uint256[] memory claimIds = new uint256[](1);
        claimIds[0] = ticketId;
        uint32[] memory brackets = new uint32[](1);
        brackets[0] = 5; // match 6

        vm.startPrank(user1, user1);
        lottery.claimTickets(1, claimIds, brackets);

        vm.expectRevert(bytes("Not the owner"));
        lottery.claimTickets(1, claimIds, brackets);
        vm.stopPrank();
    }

    function test_PreventClaimingWithWrongBracket() public {
        uint256 endTime = block.timestamp + LENGTH_LOTTERY + 1000;
        _startLottery(endTime);

        uint32[] memory tickets = new uint32[](1);
        tickets[0] = 1000001;

        vm.startPrank(user1, user1);
        lottery.buyTickets(1, tickets);
        vm.stopPrank();

        vm.warp(endTime + 1);

        vm.startPrank(operator, operator);
        lottery.closeLottery(1);
        vm.stopPrank();

        _fulfillVrf(1, 222222); // finalNumber = 1222222

        vm.startPrank(operator, operator);
        lottery.drawFinalNumberAndMakeLotteryClaimable(1, false);
        vm.stopPrank();

        (uint256[] memory ids, , , ) = lottery.viewUserInfoForLotteryId(user1, 1, 0, 1);
        uint256 ticketId = ids[0];

        uint256[] memory claimIds = new uint256[](1);
        claimIds[0] = ticketId;
        uint32[] memory brackets = new uint32[](1);
        brackets[0] = 5;

        vm.startPrank(user1, user1);
        vm.expectRevert(bytes("No prize for this bracket"));
        lottery.claimTickets(1, claimIds, brackets);
        vm.stopPrank();
    }

    function test_PreventClaimFromNonOwner() public {
        uint256 endTime = block.timestamp + LENGTH_LOTTERY + 1000;
        _startLottery(endTime);

        uint32[] memory tickets = new uint32[](1);
        tickets[0] = 1111111;

        vm.startPrank(user1, user1);
        lottery.buyTickets(1, tickets);
        vm.stopPrank();

        vm.warp(endTime + 1);

        vm.startPrank(operator, operator);
        lottery.closeLottery(1);
        vm.stopPrank();

        _fulfillVrf(1, 111111); // finalNumber = 1111111

        vm.startPrank(operator, operator);
        lottery.drawFinalNumberAndMakeLotteryClaimable(1, false);
        vm.stopPrank();

        (uint256[] memory ids, , , ) = lottery.viewUserInfoForLotteryId(user1, 1, 0, 1);
        uint256 ticketId = ids[0];

        uint256[] memory claimIds = new uint256[](1);
        claimIds[0] = ticketId;
        uint32[] memory brackets = new uint32[](1);
        brackets[0] = 5;

        vm.startPrank(user2, user2);
        vm.expectRevert(bytes("Not the owner"));
        lottery.claimTickets(1, claimIds, brackets);
        vm.stopPrank();
    }
}


