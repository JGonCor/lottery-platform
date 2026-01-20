import 'dotenv/config';
import { Wallet, Contract, formatUnits } from 'ethers';
import fs from 'fs';
import { makeProvider, assertChainId, assertDeployed, getPrivateKeyForRole, txUrl } from './_shared.js';

/**
 * Script para reintentar la solicitud VRF cuando Chainlink falla o está mal configurado.
 * Usa la función retryRandomNumber() del contrato NexusLottery.
 */
async function main() {
    const { provider, net } = makeProvider();
    await assertChainId(provider, net.chainId);

    let privateKey;
    try {
        privateKey = getPrivateKeyForRole('operator');
    } catch (e) {
        console.error(`❌ ${e.message}`);
        process.exit(1);
    }

    const signer = new Wallet(privateKey, provider);

    console.log(`🌐 Network: ${net.network} (chainId=${net.chainId})`);
    console.log('🧑‍💼 Operator:', signer.address);
    console.log('💰 Balance:', formatUnits(await provider.getBalance(signer.address)), 'BNB');

    const lotteryAddress = process.env.REACT_APP_LOTTERY_CONTRACT_ADDRESS;
    const rngAddress = process.env.REACT_APP_RNG_CONTRACT_ADDRESS;

    if (!lotteryAddress || !rngAddress) {
        console.error('❌ Faltan direcciones de contratos en .env');
        process.exit(1);
    }

    console.log('\n📍 NexusLottery:', lotteryAddress);
    console.log('📍 RandomNumberGenerator:', rngAddress);

    await assertDeployed(provider, lotteryAddress, 'NexusLottery');
    await assertDeployed(provider, rngAddress, 'RandomNumberGenerator');

    // Load ABIs
    const lotteryABI = JSON.parse(
        fs.readFileSync('./artifacts/src/contracts/solidity/NexusLottery.sol/NexusLottery.json', 'utf8')
    ).abi;

    const rngABI = JSON.parse(
        fs.readFileSync('./artifacts/src/contracts/solidity/RandomNumberGenerator.sol/RandomNumberGenerator.json', 'utf8')
    ).abi;

    const lottery = new Contract(lotteryAddress, lotteryABI, signer);
    const rng = new Contract(rngAddress, rngABI, provider);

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

    console.log('  Estado:', statusNames[status]);

    if (status !== 2) {
        console.error(`\n❌ La lotería no está en estado Close (está en ${statusNames[status]})`);
        console.error('   La función retryRandomNumber solo funciona cuando la lotería está cerrada.');
        process.exit(1);
    }

    // Check current VRF configuration
    console.log('\n🔍 Verificando configuración VRF...');
    const keyHash = await rng.keyHash();
    const subscriptionId = await rng.subscriptionId();
    const latestLotteryId = await rng.latestLotteryId();

    console.log('   KeyHash:', keyHash);
    console.log('   SubscriptionId:', subscriptionId.toString());
    console.log('   Última Lottery con números:', latestLotteryId.toString());

    // Check if VRF already responded
    if (currentId.toString() === latestLotteryId.toString()) {
        console.log('\n✅ ¡El VRF ya respondió! Los números ya están disponibles.');
        console.log('   Ejecuta: node scripts/draw-lottery.js');
        process.exit(0);
    }

    // Check retry limits
    const requestCount = await lottery.randomRequestCount(currentId);
    const lastTimestamp = await lottery.lastRandomRequestTimestamp(currentId);
    const COOLDOWN = 5 * 60; // 5 minutes
    const MAX_REQUESTS = 5;

    console.log('\n📊 Estado de reintentos:');
    console.log('   Intentos realizados:', requestCount.toString(), `/ ${MAX_REQUESTS}`);
    console.log('   Último intento:', new Date(Number(lastTimestamp) * 1000).toISOString());

    const now = Math.floor(Date.now() / 1000);
    const timeUntilRetry = Number(lastTimestamp) + COOLDOWN - now;

    if (timeUntilRetry > 0) {
        console.error(`\n⏳ Debes esperar ${Math.ceil(timeUntilRetry / 60)} minutos más antes de reintentar.`);
        console.error(`   Próximo intento disponible: ${new Date((Number(lastTimestamp) + COOLDOWN) * 1000).toISOString()}`);
        process.exit(1);
    }

    if (Number(requestCount) >= MAX_REQUESTS) {
        console.error(`\n❌ Se alcanzó el límite máximo de reintentos (${MAX_REQUESTS})`);
        console.error('   La lotería está atascada. Necesitas intervención manual.');
        process.exit(1);
    }

    // Execute retry
    console.log('\n🔄 Ejecutando retryRandomNumber...');
    console.log('   Esto enviará una nueva solicitud VRF a Chainlink.');

    try {
        const tx = await lottery.retryRandomNumber(currentId);
        console.log('⛓️  Tx hash:', tx.hash);
        console.log('🔗 Ver en BSCScan:', txUrl(net.explorerUrl, tx.hash));
        console.log('⏳ Esperando confirmación...');

        const receipt = await tx.wait();
        console.log('✅ ¡Reintento ejecutado exitosamente!');
        console.log('   Block:', receipt.blockNumber);
        console.log('   Gas usado:', receipt.gasUsed.toString());

        console.log('\n📋 SIGUIENTE PASO:');
        console.log('   1. Espera 2-5 minutos para que Chainlink VRF responda');
        console.log('   2. Ejecuta: node scripts/check-vrf-status.js');
        console.log('   3. Cuando los números estén listos, ejecuta: node scripts/draw-lottery.js');

    } catch (error) {
        console.error('\n❌ Error al reintentar VRF:');

        if (error.reason) {
            console.error('   Razón:', error.reason);
        } else if (error.message) {
            console.error('   Mensaje:', error.message);
        }

        if (error.message?.includes('Retry too soon')) {
            console.error('\n   💡 Debes esperar 5 minutos entre reintentos');
        } else if (error.message?.includes('Too many random requests')) {
            console.error('\n   💡 Se alcanzó el límite de reintentos');
        } else if (error.message?.includes('Random already received')) {
            console.error('\n   💡 El VRF ya respondió. Ejecuta draw-lottery.js');
        }

        throw error;
    }
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
