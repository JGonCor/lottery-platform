import {
    BigInt,
    Address
} from "@graphprotocol/graph-ts";

import {
    LotteryOpen,
    LotteryClose,
    LotteryNumberDrawn,
    TicketsPurchase,
    TicketsClaim,
    LotteryInjection
} from "../generated/NexusLottery/NexusLottery";

import {
    Lottery,
    User,
    Protocol
} from "../generated/schema";

// =========================================
// Helper Functions
// =========================================

const PROTOCOL_ID = "1";
const ZERO = BigInt.fromI32(0);
const ONE = BigInt.fromI32(1);

function getOrCreateProtocol(): Protocol {
    let protocol = Protocol.load(PROTOCOL_ID);

    if (protocol === null) {
        protocol = new Protocol(PROTOCOL_ID);
        protocol.totalLotteries = ZERO;
        protocol.totalTicketsSold = ZERO;
        protocol.totalUsdtCollected = ZERO;
        protocol.totalUsdtDistributed = ZERO;
        protocol.totalUsers = ZERO;
    }

    return protocol;
}

function getOrCreateUser(address: Address): User {
    let userId = address.toHexString();
    let user = User.load(userId);

    if (user === null) {
        user = new User(userId);
        user.totalTickets = ZERO;
        user.totalWon = ZERO;
        user.totalSpent = ZERO;
        user.lotteriesParticipated = ZERO;
        user.save();

        // Increment total users
        let protocol = getOrCreateProtocol();
        protocol.totalUsers = protocol.totalUsers.plus(ONE);
        protocol.save();
    }

    return user;
}

function getLottery(lotteryId: BigInt): Lottery | null {
    return Lottery.load(lotteryId.toString());
}

// =========================================
// Event Handlers
// =========================================

/**
 * Handle LotteryOpen event
 * Emitted when a new lottery round starts
 */
export function handleLotteryOpen(event: LotteryOpen): void {
    let lotteryId = event.params.lotteryId;
    let lottery = new Lottery(lotteryId.toString());

    lottery.status = 1; // Open
    lottery.startTime = event.params.startTime;
    lottery.endTime = event.params.endTime;
    lottery.priceTicketInUsdt = event.params.priceTicketInUsdt;
    lottery.discountDivisor = ZERO;
    lottery.rewardsBreakdown = [];
    lottery.treasuryFee = ZERO;
    lottery.amountCollectedInUsdt = ZERO;
    lottery.finalNumber = null;
    lottery.firstTicketId = event.params.firstTicketId;
    lottery.firstTicketIdNextLottery = event.params.firstTicketId;
    lottery.countWinnersPerBracket = [ZERO, ZERO, ZERO, ZERO, ZERO, ZERO];
    lottery.usdtPerBracket = [ZERO, ZERO, ZERO, ZERO, ZERO, ZERO];
    lottery.createdAtBlock = event.block.number;
    lottery.createdAtTimestamp = event.block.timestamp;

    lottery.save();

    // Update protocol stats
    let protocol = getOrCreateProtocol();
    protocol.totalLotteries = protocol.totalLotteries.plus(ONE);
    protocol.save();
}

/**
 * Handle LotteryClose event
 * Emitted when lottery is closed for ticket purchases
 */
export function handleLotteryClose(event: LotteryClose): void {
    let lottery = getLottery(event.params.lotteryId);

    if (lottery !== null) {
        lottery.status = 2; // Close
        lottery.firstTicketIdNextLottery = event.params.firstTicketIdNextLottery;
        lottery.save();
    }
}

/**
 * Handle LotteryNumberDrawn event
 * Emitted when winning number is drawn and lottery becomes claimable
 */
export function handleLotteryNumberDrawn(event: LotteryNumberDrawn): void {
    let lottery = getLottery(event.params.lotteryId);

    if (lottery !== null) {
        lottery.status = 3; // Claimable
        lottery.finalNumber = event.params.finalNumber;
        lottery.save();
    }
}

/**
 * Handle TicketsPurchase event
 * Emitted when a user purchases tickets
 * Note: Event only has count, not individual ticket data
 */
export function handleTicketsPurchase(event: TicketsPurchase): void {
    let buyer = event.params.buyer;
    let lotteryId = event.params.lotteryId;
    let numberTickets = event.params.numberTickets;

    let lottery = getLottery(lotteryId);
    if (lottery === null) return;

    let user = getOrCreateUser(buyer);

    // Calculate ticket cost (simplified - actual has discount)
    let ticketCost = lottery.priceTicketInUsdt.times(numberTickets);

    // Update user stats
    user.totalTickets = user.totalTickets.plus(numberTickets);
    user.totalSpent = user.totalSpent.plus(ticketCost);
    user.lotteriesParticipated = user.lotteriesParticipated.plus(ONE);
    user.save();

    // Update lottery amount collected
    lottery.amountCollectedInUsdt = lottery.amountCollectedInUsdt.plus(ticketCost);
    lottery.save();

    // Update protocol stats
    let protocol = getOrCreateProtocol();
    protocol.totalTicketsSold = protocol.totalTicketsSold.plus(numberTickets);
    protocol.totalUsdtCollected = protocol.totalUsdtCollected.plus(ticketCost);
    protocol.save();
}

/**
 * Handle TicketsClaim event
 * Emitted when a user claims winning tickets
 */
export function handleTicketsClaim(event: TicketsClaim): void {
    let claimer = event.params.claimer;
    let amount = event.params.amount;

    let user = getOrCreateUser(claimer);

    // Update user winnings
    user.totalWon = user.totalWon.plus(amount);
    user.save();

    // Update protocol stats
    let protocol = getOrCreateProtocol();
    protocol.totalUsdtDistributed = protocol.totalUsdtDistributed.plus(amount);
    protocol.save();
}

/**
 * Handle LotteryInjection event
 * Emitted when funds are injected into the lottery
 */
export function handleLotteryInjection(event: LotteryInjection): void {
    let lottery = getLottery(event.params.lotteryId);

    if (lottery !== null) {
        lottery.amountCollectedInUsdt = lottery.amountCollectedInUsdt.plus(event.params.injectedAmount);
        lottery.save();

        // Update protocol stats
        let protocol = getOrCreateProtocol();
        protocol.totalUsdtCollected = protocol.totalUsdtCollected.plus(event.params.injectedAmount);
        protocol.save();
    }
}
