import 'dotenv/config';
import { Wallet, JsonRpcProvider, Contract, formatUnits, parseUnits } from 'ethers';
import fs from 'fs';
import path from 'path';

/**
 * Bot Manager - Unified Lottery Automation Script
 * 
 * This script acts as an "auto-pilot" for the Nexus Lottery.
 * It runs infinitely, checking the lottery status and performing
 * the necessary actions to keep the lottery running.
 * 
 * Features:
 * - Infinite loop with configurable sleep interval
 * - Auto-starts new lotteries when previous is claimable
 * - Auto-closes lotteries when end time passes
 * - Auto-draws winning numbers when lottery is closed
 * - File + console logging
 * - Auto-retry on network errors
 * 
 * Usage:
 *   node scripts/bot-manager.js
 * 
 * Environment variables:
 *   PRIVATE_KEY           - Required: Operator wallet private key
 *   REACT_APP_LOTTERY_CONTRACT_ADDRESS - Required: Lottery contract address
 *   REACT_APP_BSC_TESTNET_RPC - Optional: RPC endpoint
 *   BOT_CHECK_INTERVAL    - Optional: Check interval in seconds (default: 60)
 *   AUTO_INJECTION        - Optional: Reinvest unclaimed funds (default: false)
 *   LOTTERY_INTERVAL      - Optional: Lottery duration in seconds (default: 86400 = 24h)
 *   TICKET_PRICE_USDT     - Optional: Ticket price (default: 5)
 *   DISCOUNT_DIVISOR      - Optional: Discount divisor (default: 300)
 *   TREASURY_FEE          - Optional: Treasury fee in basis points (default: 1000 = 10%)
 *   REWARDS_BREAKDOWN     - Optional: Comma-separated rewards (must sum to 10000)
 */

// =============================================================================
// Configuration
// =============================================================================

const CONFIG = {
    checkInterval: Number(process.env.BOT_CHECK_INTERVAL || 60) * 1000, // ms
    maxRetries: 5,
    retryDelay: 5000, // 5 seconds
    logDir: './logs',
    logFile: 'bot-manager.log'
};

const STATUS_NAMES = { 0: 'Pending', 1: 'Open', 2: 'Close', 3: 'Claimable' };

// =============================================================================
// Logging
// =============================================================================

function ensureLogDir() {
    if (!fs.existsSync(CONFIG.logDir)) {
        fs.mkdirSync(CONFIG.logDir, { recursive: true });
    }
}

function log(level, message, data = null) {
    const timestamp = new Date().toISOString();
    const logEntry = {
        timestamp,
        level,
        message,
        ...(data && { data })
    };

    const consoleMessage = `[${timestamp}] [${level}] ${message}`;
    const fileMessage = JSON.stringify(logEntry);

    // Console output with colors
    switch (level) {
        case 'INFO':
            console.log(`ℹ️  ${consoleMessage}`, data ? JSON.stringify(data) : '');
            break;
        case 'SUCCESS':
            console.log(`✅ ${consoleMessage}`, data ? JSON.stringify(data) : '');
            break;
        case 'WARN':
            console.warn(`⚠️  ${consoleMessage}`, data ? JSON.stringify(data) : '');
            break;
        case 'ERROR':
            console.error(`❌ ${consoleMessage}`, data ? JSON.stringify(data) : '');
            break;
        case 'ACTION':
            console.log(`🚀 ${consoleMessage}`, data ? JSON.stringify(data) : '');
            break;
        default:
            console.log(consoleMessage, data ? JSON.stringify(data) : '');
    }

    // File output
    ensureLogDir();
    const logPath = path.join(CONFIG.logDir, CONFIG.logFile);
    fs.appendFileSync(logPath, fileMessage + '\n');
}

// =============================================================================
// Contract Setup
// =============================================================================

function setupContracts() {
    const rpcUrl = process.env.REACT_APP_BSC_TESTNET_RPC ||
        process.env.BSC_TESTNET_RPC ||
        'https://data-seed-prebsc-1-s1.binance.org:8545/';

    if (!process.env.PRIVATE_KEY) {
        throw new Error('PRIVATE_KEY not set in .env');
    }

    const lotteryAddress = process.env.REACT_APP_LOTTERY_CONTRACT_ADDRESS ||
        process.env.LOTTERY_ADDRESS;
    if (!lotteryAddress) {
        throw new Error('REACT_APP_LOTTERY_CONTRACT_ADDRESS not set in .env');
    }

    const provider = new JsonRpcProvider(rpcUrl);
    const signer = new Wallet(process.env.PRIVATE_KEY, provider);

    // Load ABI
    const abiPath = './artifacts/src/contracts/solidity/NexusLottery.sol/NexusLottery.json';
    if (!fs.existsSync(abiPath)) {
        throw new Error(`ABI file not found: ${abiPath}. Run 'npx hardhat compile' first.`);
    }
    const lotteryABI = JSON.parse(fs.readFileSync(abiPath, 'utf8')).abi;
    const lottery = new Contract(lotteryAddress, lotteryABI, signer);

    return { provider, signer, lottery, lotteryAddress };
}

// =============================================================================
// Lottery Actions
// =============================================================================

async function startNewLottery(lottery, signer) {
    log('ACTION', 'Starting new lottery...');

    const NOW = Math.floor(Date.now() / 1000);
    const intervalSeconds = Number(process.env.LOTTERY_INTERVAL || 24 * 60 * 60);
    const endTime = NOW + intervalSeconds;

    const ticketPriceUsdt = parseUnits(
        (process.env.TICKET_PRICE_USDT || '5').toString(),
        18
    );

    const discountDivisor = Number(process.env.DISCOUNT_DIVISOR || 300);

    const rewardsOverride = process.env.REWARDS_BREAKDOWN
        ? process.env.REWARDS_BREAKDOWN.split(',').map((x) => Number(x.trim()))
        : null;
    const DEFAULT_REWARDS = [200, 300, 1000, 1500, 2000, 5000];
    const isValidRewards = (arr) =>
        Array.isArray(arr) &&
        arr.length === 6 &&
        arr.every((value) => Number.isFinite(value) && value >= 0) &&
        arr.reduce((a, b) => a + b, 0) === 10000;
    const rewardsBreakdown = isValidRewards(rewardsOverride) ? rewardsOverride : DEFAULT_REWARDS;

    const treasuryFee = Number(process.env.TREASURY_FEE || 1000);

    log('INFO', 'Lottery parameters', {
        endTime,
        ticketPriceUsdt: formatUnits(ticketPriceUsdt, 18),
        discountDivisor,
        rewardsBreakdown,
        treasuryFee
    });

    const tx = await lottery.startLottery(
        endTime,
        ticketPriceUsdt,
        discountDivisor,
        rewardsBreakdown,
        treasuryFee
    );

    log('INFO', 'Transaction sent', { hash: tx.hash });
    const receipt = await tx.wait();
    log('SUCCESS', 'Lottery started successfully!', {
        block: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString()
    });

    return true;
}

async function closeLottery(lottery, currentId) {
    log('ACTION', 'Closing lottery...', { lotteryId: currentId.toString() });

    const tx = await lottery.closeLottery(currentId);
    log('INFO', 'Transaction sent', { hash: tx.hash });

    const receipt = await tx.wait();
    log('SUCCESS', 'Lottery closed successfully!', {
        block: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString()
    });

    return true;
}

async function drawLottery(lottery, currentId) {
    log('ACTION', 'Drawing winning numbers...', { lotteryId: currentId.toString() });

    const autoInjection = process.env.AUTO_INJECTION === 'true';

    const tx = await lottery.drawFinalNumberAndMakeLotteryClaimable(currentId, autoInjection);
    log('INFO', 'Transaction sent', { hash: tx.hash });

    const receipt = await tx.wait();
    log('SUCCESS', 'Draw completed successfully!', {
        block: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString()
    });

    // Get results
    const updatedData = await lottery.viewLottery(currentId);
    const finalNumber = updatedData.finalNumber.toString();

    log('SUCCESS', 'Lottery results', {
        finalNumber,
        winners: updatedData.countWinnersPerBracket.map(w => w.toString())
    });

    return true;
}

// =============================================================================
// Main Loop
// =============================================================================

async function checkAndAct() {
    const { provider, signer, lottery, lotteryAddress } = setupContracts();

    try {
        // Check balance
        const balance = await provider.getBalance(signer.address);
        const balanceBNB = formatUnits(balance, 18);
        if (parseFloat(balanceBNB) < 0.01) {
            log('WARN', 'Low BNB balance', { balance: balanceBNB });
        }

        // Get current lottery ID
        const currentId = await lottery.viewCurrentLotteryId();
        const currentIdNum = Number(currentId);

        if (currentIdNum === 0) {
            // No lottery exists, start first one
            log('INFO', 'No lottery exists. Starting first lottery...');
            await startNewLottery(lottery, signer);
            return;
        }

        // Get lottery data
        const lotteryData = await lottery.viewLottery(currentId);
        const status = Number(lotteryData.status);
        const endTime = Number(lotteryData.endTime);
        const startTime = Number(lotteryData.startTime);

        // Get current block time
        const latestBlock = await provider.getBlock('latest');
        const now = latestBlock.timestamp;

        log('INFO', 'Current lottery status', {
            lotteryId: currentIdNum,
            status: STATUS_NAMES[status],
            endTime: new Date(endTime * 1000).toISOString(),
            now: new Date(now * 1000).toISOString()
        });

        // Decision tree based on status
        switch (status) {
            case 0: // Pending
                // Check if startTime has passed (shouldn't happen normally)
                if (now >= startTime) {
                    log('WARN', 'Lottery is Pending but startTime passed. This is unusual.');
                }
                break;

            case 1: // Open
                // Check if endTime has passed
                if (now >= endTime) {
                    log('INFO', 'Lottery has expired, closing...');
                    await closeLottery(lottery, currentId);
                } else {
                    const timeLeft = endTime - now;
                    const hoursLeft = Math.floor(timeLeft / 3600);
                    const minutesLeft = Math.floor((timeLeft % 3600) / 60);
                    log('INFO', `Lottery is Open. Time remaining: ${hoursLeft}h ${minutesLeft}m`);
                }
                break;

            case 2: // Close
                // Lottery is closed, ready for drawing
                log('INFO', 'Lottery is closed. Drawing winning numbers...');
                await drawLottery(lottery, currentId);
                break;

            case 3: // Claimable
                // Previous lottery is done, start a new one
                log('INFO', 'Previous lottery is Claimable. Starting new lottery...');
                await startNewLottery(lottery, signer);
                break;

            default:
                log('WARN', 'Unknown lottery status', { status });
        }

    } catch (error) {
        log('ERROR', 'Error in check cycle', {
            message: error.message,
            code: error.code
        });
        throw error;
    }
}

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function runWithRetry(fn, retries = CONFIG.maxRetries) {
    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            await fn();
            return true;
        } catch (error) {
            const isNetworkError =
                error.code === 'NETWORK_ERROR' ||
                error.code === 'TIMEOUT' ||
                error.code === 'SERVER_ERROR' ||
                error.message?.includes('network') ||
                error.message?.includes('timeout') ||
                error.message?.includes('ECONNREFUSED');

            if (isNetworkError && attempt < retries) {
                const delay = CONFIG.retryDelay * attempt; // Exponential backoff
                log('WARN', `Network error. Retrying in ${delay / 1000}s...`, {
                    attempt,
                    maxRetries: retries,
                    error: error.message
                });
                await sleep(delay);
            } else {
                throw error;
            }
        }
    }
    return false;
}

async function main() {
    console.log('\n');
    console.log('╔══════════════════════════════════════════════════════════════╗');
    console.log('║           🎰 NEXUS LOTTERY BOT MANAGER 🎰                   ║');
    console.log('╠══════════════════════════════════════════════════════════════╣');
    console.log('║  Automated lottery management: start, close, draw           ║');
    console.log('║  Running indefinitely - Press Ctrl+C to stop                ║');
    console.log('╚══════════════════════════════════════════════════════════════╝');
    console.log('\n');

    log('INFO', 'Bot Manager starting...', {
        checkInterval: CONFIG.checkInterval / 1000 + 's',
        logFile: path.join(CONFIG.logDir, CONFIG.logFile)
    });

    // Initial setup check
    try {
        const { signer, lotteryAddress } = setupContracts();
        log('INFO', 'Configuration valid', {
            operator: signer.address,
            lotteryAddress
        });
    } catch (error) {
        log('ERROR', 'Configuration error', { message: error.message });
        process.exit(1);
    }

    // Main infinite loop
    let cycleCount = 0;
    while (true) {
        cycleCount++;
        log('INFO', `Starting check cycle #${cycleCount}`);

        try {
            await runWithRetry(checkAndAct);
        } catch (error) {
            log('ERROR', 'Check cycle failed after retries', {
                cycle: cycleCount,
                error: error.message
            });
            // Continue to next cycle instead of crashing
        }

        log('INFO', `Sleeping for ${CONFIG.checkInterval / 1000} seconds...`);
        await sleep(CONFIG.checkInterval);
    }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
    log('INFO', 'Received SIGINT. Shutting down gracefully...');
    process.exit(0);
});

process.on('SIGTERM', () => {
    log('INFO', 'Received SIGTERM. Shutting down gracefully...');
    process.exit(0);
});

// Start the bot
main().catch((error) => {
    log('ERROR', 'Fatal error', { error: error.message });
    process.exit(1);
});
