const { expect } = require("chai");
const hre = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

const { ethers } = hre;

describe("Nexus Lottery Audit Tests", function () {
    let lottery, rng, usdt, vrf;
    let owner, operator, treasury, injector, user1, user2;

    const TICKET_PRICE = ethers.parseEther("5");
    const LENGTH_LOTTERY = 4 * 60 * 60; // 4 hours

    beforeEach(async function () {
        [owner, operator, treasury, injector, user1, user2] = await ethers.getSigners();

        // Deploy Mocks
        const MockVRFFactory = await ethers.getContractFactory("MockVRFCoordinator");
        vrf = await MockVRFFactory.deploy();

        const MockUSDTFactory = await ethers.getContractFactory("MockERC20");
        usdt = await MockUSDTFactory.deploy();

        // Deploy RNG
        const RNGFactory = await ethers.getContractFactory("RandomNumberGenerator");
        rng = await RNGFactory.deploy(await vrf.getAddress());

        // Setup RNG
        await rng.setKeyHash(ethers.keccak256(ethers.toUtf8Bytes("keyhash")));
        await rng.setSubscriptionId(1);

        // Deploy Lottery
        const LotteryFactory = await ethers.getContractFactory("NexusLottery");
        lottery = await LotteryFactory.deploy(await usdt.getAddress(), await rng.getAddress());

        // Setup Lottery
        await rng.setLotteryAddress(await lottery.getAddress());
        await lottery.setOperatorAndTreasuryAndInjectorAddresses(
            operator.address,
            treasury.address,
            injector.address
        );

        // Mint USDT to users
        await usdt.mint(user1.address, ethers.parseEther("1000"));
        await usdt.mint(user2.address, ethers.parseEther("1000"));
        await usdt.connect(user1).approve(await lottery.getAddress(), ethers.MaxUint256);
        await usdt.connect(user2).approve(await lottery.getAddress(), ethers.MaxUint256);
    });

    it("Should prevent buying tickets when lottery is closed/expired", async function () {
        const now = await time.latest();
        const endTime = now + LENGTH_LOTTERY + 1000;

        // Start Lottery
        const rewards = [200, 300, 1000, 1500, 2000, 5000];
        await lottery.connect(operator).startLottery(
            endTime,
            TICKET_PRICE,
            300,
            rewards,
            2000
        );

        // Move time past end
        await time.increaseTo(endTime + 10);

        // Attempt buy
        await expect(
            lottery.connect(user1).buyTickets(1, [1000001])
        ).to.be.revertedWith("Lottery is over");
    });

    it("Should handle drawing with zero tickets", async function () {
        const now = await time.latest();
        const endTime = now + LENGTH_LOTTERY + 1000;

        await lottery.connect(operator).startLottery(endTime, TICKET_PRICE, 300, [200, 300, 1000, 1500, 2000, 5000], 2000);
        await time.increaseTo(endTime + 10);

        // Close
        await lottery.connect(operator).closeLottery(1);

        // Fulfill VRF
        const requestId = 1; // Assuming first request
        await vrf.fulfillRandomWords(requestId, [123456789]);

        // Draw
        await expect(
            lottery.connect(operator).drawFinalNumberAndMakeLotteryClaimable(1, false)
        ).to.emit(lottery, "LotteryNumberDrawn");

        // Verify status is Claimable (3)
        const lot = await lottery.viewLottery(1);
        expect(Number(lot.status)).to.equal(3);
    });

    it("Should prevent double claiming", async function () {
        const now = await time.latest();
        const endTime = now + LENGTH_LOTTERY + 1000;

        await lottery.connect(operator).startLottery(endTime, TICKET_PRICE, 300, [200, 300, 1000, 1500, 2000, 5000], 2000);

        // User buys winning ticket (we will force win)
        // 1111111 = Match 6
        await lottery.connect(user1).buyTickets(1, [1111111]);

        await time.increaseTo(endTime + 10);
        await lottery.connect(operator).closeLottery(1);

        // Force VRF result. 
        // Logic: 1000000 + (111111 % 1000000) = 1111111. 
        // Random must be 111111
        await vrf.fulfillRandomWords(1, [111111]); // Will result in 1111111

        await lottery.connect(operator).drawFinalNumberAndMakeLotteryClaimable(1, false);

        // Verify User has winning ticket
        const ticketId = await lottery.viewUserInfoForLotteryId(user1.address, 1, 0, 1);
        // ticketId 0: id

        const id = ticketId[0][0]; // First element of first array

        // Claim first time (Bracket 5 = Match 6)
        await lottery.connect(user1).claimTickets(1, [id], [5]);

        // Claim second time
        await expect(
            lottery.connect(user1).claimTickets(1, [id], [5])
        ).to.be.revertedWith("Not the owner"); // Ownership is burned (set to address(0))
    });

    it("Should prevent claiming with wrong bracket", async function () {
        const now = await time.latest();
        const endTime = now + LENGTH_LOTTERY + 1000;

        await lottery.connect(operator).startLottery(endTime, TICKET_PRICE, 300, [200, 300, 1000, 1500, 2000, 5000], 2000);

        // User buys ticket 1000001
        await lottery.connect(user1).buyTickets(1, [1000001]);

        await time.increaseTo(endTime + 10);
        await lottery.connect(operator).closeLottery(1);

        // Winner is 1111111 (No match likely, or maybe 1 match)
        // 1000001 vs 1111111
        // Digit 1: 1 vs 1 (Match)
        // Digit 2: 0 vs 1 (No)
        // ...
        // Let's force winner to be 1000001 to ensure full match, but claim for wrong thing?
        // Or force No Win and try to claim.

        await vrf.fulfillRandomWords(1, [222222]); // Result 1222222.
        // Ticket 1000001. Match?
        // 1 + (1%10) = 2. 1 + (2%10) = 3.
        // Transformation logic implies specific structure.

        await lottery.connect(operator).drawFinalNumberAndMakeLotteryClaimable(1, false);

        // Try Claiming bracket 5
        const ticketId = (await lottery.viewUserInfoForLotteryId(user1.address, 1, 0, 1))[0][0];

        await expect(
            lottery.connect(user1).claimTickets(1, [ticketId], [5])
        ).to.be.revertedWith("No prize for this bracket");
    });

    it("Should prevent claim from non-owner", async function () {
        const now = await time.latest();
        const endTime = now + LENGTH_LOTTERY + 1000;

        await lottery.connect(operator).startLottery(endTime, TICKET_PRICE, 300, [200, 300, 1000, 1500, 2000, 5000], 2000);
        await lottery.connect(user1).buyTickets(1, [1111111]);
        await time.increaseTo(endTime + 10);
        await lottery.connect(operator).closeLottery(1);
        await vrf.fulfillRandomWords(1, [111111]);
        await lottery.connect(operator).drawFinalNumberAndMakeLotteryClaimable(1, false);

        const ticketId = (await lottery.viewUserInfoForLotteryId(user1.address, 1, 0, 1))[0][0];

        // User 2 tries to claim User 1's ticket
        await expect(
            lottery.connect(user2).claimTickets(1, [ticketId], [5])
        ).to.be.revertedWith("Not the owner");
    });
});
