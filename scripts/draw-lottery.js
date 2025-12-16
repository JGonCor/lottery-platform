import 'dotenv/config';
import { Wallet, JsonRpcProvider, Contract, formatUnits } from 'ethers';
import fs from 'fs';

// Draw final numbers and make lottery claimable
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

    console.log('  Estado actual:', statusNames[status]);
    console.log('  Tickets vendidos:', lotteryData.amountCollectedInUsdt.toString());

    // Validate we can draw
    if (status !== 2) {
        console.error('\n❌ ERROR: La lotería no está en estado Close');
        console.error('   Estado actual:', statusNames[status]);
        console.error('   Solo puedes sortear loterías en estado Close');

        if (status === 1) {
            console.error('\n   💡 Primero debes cerrar la lotería:');
            console.error('      node scripts/close-lottery.js');
        } else if (status === 3) {
            console.error('\n   💡 Esta lotería ya fue sorteada');
        }

        process.exit(1);
    }

    // Auto-injection: reinvierte fondos no reclamados en la siguiente lotería
    const autoInjection = process.env.AUTO_INJECTION === 'true' || false;

    console.log('\n🎲 Parámetros del sorteo:');
    console.log('  autoInjection:', autoInjection ? 'SÍ (reinvierte fondos no ganados)' : 'NO (envía todo a treasury)');

    console.log('\n🚀 Ejecutando sorteo...');
    console.log('   Esto generará números aleatorios y calculará premios');

    try {
        const tx = await lottery.drawFinalNumberAndMakeLotteryClaimable(currentId, autoInjection);
        console.log('⛓️  Tx hash:', tx.hash);
        console.log('🔗 Ver en BSCScan:', `https://testnet.bscscan.com/tx/${tx.hash}`);
        console.log('⏳ Esperando confirmación...');

        const receipt = await tx.wait();
        console.log('✅ ¡Sorteo completado exitosamente!');
        console.log('   Block:', receipt.blockNumber);
        console.log('   Gas usado:', receipt.gasUsed.toString());

        // Get updated lottery data to show results
        const updatedData = await lottery.viewLottery(currentId);
        const finalNumber = updatedData.finalNumber.toString();

        console.log('\n🎉 RESULTADOS DEL SORTEO:');
        console.log('   Número ganador:', finalNumber);
        console.log('   Estado:', 'Claimable');

        console.log('\n🏆 Ganadores por bracket:');
        for (let i = 0; i <= 5; i++) {
            const winners = updatedData.countWinnersPerBracket[i].toString();
            const prize = formatUnits(updatedData.usdtPerBracket[i], 18);
            const digits = i + 1;
            const label = `${digits} ${digits === 1 ? 'acierto' : 'aciertos'}`;
            console.log(`   Bracket ${i} (${label}): ${winners} ganadores - ${prize} USDT c/u`);
        }

        console.log('\n📋 SIGUIENTE PASO:');
        console.log('   Los ganadores ya pueden reclamar sus premios');
        console.log('   Puedes iniciar una nueva lotería con: node scripts/start-lottery-direct.js');
    } catch (error) {
        console.error('\n❌ Error al ejecutar el sorteo:');

        if (error.reason) {
            console.error('   Razón:', error.reason);
        } else if (error.message) {
            console.error('   Mensaje:', error.message);

            if (error.message.includes('Lottery not close')) {
                console.error('\n   💡 La lotería no está en estado Close');
                console.error('      Primero ciérrala con: node scripts/close-lottery.js');
            } else if (error.message.includes('Numbers not drawn')) {
                console.error('\n   💡 El generador de números aleatorios aún no respondió');
                console.error('      Espera unos minutos y vuelve a intentar');
            } else if (error.message.includes('Not operator')) {
                console.error('\n   💡 Tu wallet no es el operador del contrato');
                console.error('      Solo el operator puede ejecutar sorteos');
            }
        }

        throw error;
    }
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
