import 'dotenv/config';
import { JsonRpcProvider, Contract, formatUnits } from 'ethers';
import fs from 'fs';

// Diagnostic script to check lottery state and time discrepancies
async function main() {
    const rpcUrl = process.env.REACT_APP_BSC_TESTNET_RPC || 'https://data-seed-prebsc-1-s1.binance.org:8545/';
    const provider = new JsonRpcProvider(rpcUrl);

    const lotteryAddress = process.env.REACT_APP_LOTTERY_CONTRACT_ADDRESS;
    if (!lotteryAddress) {
        console.error('❌ REACT_APP_LOTTERY_CONTRACT_ADDRESS no configurada');
        process.exit(1);
    }

    console.log('🔍 DIAGNÓSTICO DE LOTERÍA\n');
    console.log('📍 Contrato:', lotteryAddress);
    console.log('🌐 RPC:', rpcUrl);
    console.log('');

    // Load ABI
    const lotteryABI = JSON.parse(
        fs.readFileSync('./artifacts/src/contracts/solidity/NexusLottery.sol/NexusLottery.json', 'utf8')
    ).abi;
    const lottery = new Contract(lotteryAddress, lotteryABI, provider);

    // Get current block timestamp
    const latestBlock = await provider.getBlock('latest');
    const blockTimestamp = latestBlock.timestamp;
    const blockDate = new Date(blockTimestamp * 1000);

    console.log('⏰ TIEMPOS');
    console.log('  Tiempo del sistema:', new Date().toISOString());
    console.log('  Tiempo del blockchain:', blockDate.toISOString());
    console.log('  Block timestamp:', blockTimestamp);
    console.log('  Block number:', latestBlock.number);
    console.log('');

    // Get lottery info
    const currentId = await lottery.viewCurrentLotteryId();
    console.log('🎰 INFORMACIÓN DE LA LOTERÍA');
    console.log('  Current Lottery ID:', currentId.toString());

    if (currentId.toString() === '0') {
        console.log('  ⚠️  No hay lotería activa');
        return;
    }

    const lotteryData = await lottery.viewLottery(currentId);
    const status = Number(lotteryData.status);
    const statusNames = { 0: 'Pending', 1: 'Open', 2: 'Close', 3: 'Claimable' };

    const startTime = Number(lotteryData.startTime);
    const endTime = Number(lotteryData.endTime);
    const priceTicket = formatUnits(lotteryData.priceTicketInUsdt, 18);

    console.log('  Estado:', statusNames[status] || 'Unknown', `(${status})`);
    console.log('  Start Time:', startTime, '→', new Date(startTime * 1000).toISOString());
    console.log('  End Time:', endTime, '→', new Date(endTime * 1000).toISOString());
    console.log('  Precio por ticket:', priceTicket, 'USDT');
    console.log('');

    // Calculate time differences
    const timeUntilEnd = endTime - blockTimestamp;
    const hasStarted = blockTimestamp >= startTime;
    const hasEnded = blockTimestamp >= endTime;

    console.log('⏱️  ANÁLISIS DE TIEMPO');
    console.log('  ¿Ya comenzó?:', hasStarted ? '✅ SÍ' : '❌ NO');
    console.log('  ¿Ya terminó?:', hasEnded ? '🔴 SÍ' : '✅ NO');

    if (!hasEnded) {
        const hoursLeft = Math.floor(timeUntilEnd / 3600);
        const minutesLeft = Math.floor((timeUntilEnd % 3600) / 60);
        console.log('  Tiempo restante:', `${hoursLeft}h ${minutesLeft}m`);
    } else {
        const hoursAgo = Math.floor(Math.abs(timeUntilEnd) / 3600);
        const minutesAgo = Math.floor((Math.abs(timeUntilEnd) % 3600) / 60);
        console.log('  Terminó hace:', `${hoursAgo}h ${minutesAgo}m`);
    }
    console.log('');

    // Diagnosis
    console.log('🩺 DIAGNÓSTICO\n');

    if (status === 1 && hasEnded) {
        console.log('❌ PROBLEMA DETECTADO:');
        console.log('   El estado del contrato es "Open" pero el tiempo ya expiró');
        console.log('   Esto significa que la lotería necesita ser CERRADA por el operator');
        console.log('');
        console.log('💡 SOLUCIÓN:');
        console.log('   Ejecuta: node scripts/close-lottery.js');
        console.log('   O ejecuta la función closeLottery(lotteryId) como operator');
    } else if (status === 1 && !hasEnded) {
        console.log('✅ La lotería está activa y aún no ha terminado');
        console.log('   Los usuarios pueden comprar tickets normalmente');
    } else if (status === 2) {
        console.log('⏳ La lotería está cerrada');
        console.log('   Necesitas ejecutar el sorteo (drawFinalNumberAndMakeLotteryClaimable)');
    } else if (status === 3) {
        console.log('🏆 La lotería está en estado Claimable');
        console.log('   Los ganadores pueden reclamar premios');
        console.log('   Puedes iniciar una nueva lotería con: node scripts/start-lottery-direct.js');
    }

    // Additional checks
    console.log('');
    console.log('📊 DATOS ADICIONALES');
    console.log('  First Ticket ID:', lotteryData.firstTicketId.toString());
    console.log('  First Ticket ID Next:', lotteryData.firstTicketIdNextLottery.toString());
    console.log('  Amount Collected:', formatUnits(lotteryData.amountCollectedInUsdt, 18), 'USDT');
    console.log('  Final Number:', lotteryData.finalNumber.toString());
    console.log('  Discount Divisor:', lotteryData.discountDivisor.toString());
    console.log('  Treasury Fee:', lotteryData.treasuryFee.toString(), '(10% = 1000)');
}

main().catch((error) => {
    console.error('❌ Error:', error.message);
    process.exit(1);
});
