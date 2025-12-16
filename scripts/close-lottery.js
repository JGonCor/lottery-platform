import 'dotenv/config';
import { Wallet, JsonRpcProvider, Contract, formatUnits } from 'ethers';
import fs from 'fs';

// Close an expired lottery
async function main() {
    const rpcUrl = process.env.REACT_APP_BSC_TESTNET_RPC || 'https://data-seed-prebsc-1-s1.binance.org:8545/';

    if (!process.env.PRIVATE_KEY) {
        console.error('❌ Falta PRIVATE_KEY en .env');
        process.exit(1);
    }

    const provider = new JsonRpcProvider(rpcUrl);
    const signer = new Wallet(process.env.PRIVATE_KEY, provider);

    console.log('🧑‍💼 Operator:', signer.address);
    console.log('💰 Balance:', formatUnits(await provider.getBalance(signer.address)), 'BNB');

    const lotteryAddress = process.env.REACT_APP_LOTTERY_CONTRACT_ADDRESS;
    if (!lotteryAddress) {
        console.error('❌ REACT_APP_LOTTERY_CONTRACT_ADDRESS no configurada');
        process.exit(1);
    }

    console.log('\n📍 Contrato:', lotteryAddress);

    // Load ABI
    const lotteryABI = JSON.parse(
        fs.readFileSync('./artifacts/src/contracts/solidity/NexusLottery.sol/NexusLottery.json', 'utf8')
    ).abi;
    const lottery = new Contract(lotteryAddress, lotteryABI, signer);

    // Get current lottery
    const currentId = await lottery.viewCurrentLotteryId();
    console.log('\n🎰 Current Lottery ID:', currentId.toString());

    if (currentId.toString() === '0') {
        console.error('❌ No hay lotería activa');
        process.exit(1);
    }

    // Get lottery data
    const lotteryData = await lottery.viewLottery(currentId);
    const status = Number(lotteryData.status);
    const statusNames = { 0: 'Pending', 1: 'Open', 2: 'Close', 3: 'Claimable' };

    const endTime = Number(lotteryData.endTime);
    const latestBlock = await provider.getBlock('latest');
    const blockTimestamp = latestBlock.timestamp;

    console.log('  Estado actual:', statusNames[status]);
    console.log('  End time:', new Date(endTime * 1000).toISOString());
    console.log('  Block time:', new Date(blockTimestamp * 1000).toISOString());
    console.log('  ¿Expiró?:', blockTimestamp >= endTime ? 'SÍ' : 'NO');

    // Validate we can close
    if (status !== 1) {
        console.error('\n❌ ERROR: La lotería no está en estado Open');
        console.error('   Estado actual:', statusNames[status]);
        console.error('   Solo puedes cerrar loterías en estado Open');
        process.exit(1);
    }

    if (blockTimestamp < endTime) {
        const timeLeft = endTime - blockTimestamp;
        const hoursLeft = Math.floor(timeLeft / 3600);
        const minutesLeft = Math.floor((timeLeft % 3600) / 60);
        console.error('\n❌ ERROR: La lotería aún no ha terminado');
        console.error(`   Tiempo restante: ${hoursLeft}h ${minutesLeft}m`);
        console.error('   Debes esperar a que expire el endTime');
        process.exit(1);
    }

    console.log('\n✅ La lotería está lista para cerrar');
    console.log('\n🚀 Cerrando lotería...');

    try {
        const tx = await lottery.closeLottery(currentId);
        console.log('⛓️  Tx hash:', tx.hash);
        console.log('🔗 Ver en BSCScan:', `https://testnet.bscscan.com/tx/${tx.hash}`);
        console.log('⏳ Esperando confirmación...');

        const receipt = await tx.wait();
        console.log('✅ Lotería cerrada exitosamente!');
        console.log('   Block:', receipt.blockNumber);
        console.log('   Gas usado:', receipt.gasUsed.toString());

        console.log('\n📋 SIGUIENTE PASO:');
        console.log('   Ejecuta el sorteo con: node scripts/draw-lottery.js');
        console.log('   Esto generará los números ganadores y hará la lotería "Claimable"');
    } catch (error) {
        console.error('\n❌ Error al cerrar la lotería:');

        if (error.reason) {
            console.error('   Razón:', error.reason);
        } else if (error.message) {
            console.error('   Mensaje:', error.message);

            if (error.message.includes('Lottery not open')) {
                console.error('\n   💡 La lotería no está en estado Open');
            } else if (error.message.includes('Lottery not over')) {
                console.error('\n   💡 La lotería aún no ha expirado');
                console.error('      Debes esperar a que pase el endTime');
            } else if (error.message.includes('Not operator')) {
                console.error('\n   💡 Tu wallet no es el operador del contrato');
                console.error('      Solo el operator puede cerrar loterías');
            }
        }

        throw error;
    }
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
