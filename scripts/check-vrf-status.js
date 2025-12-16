import 'dotenv/config';
import { Wallet, JsonRpcProvider, Contract, formatUnits } from 'ethers';
import fs from 'fs';

/**
 * Script para verificar el estado del RandomNumberGenerator y diagnosticar problemas con Chainlink VRF
 */
async function main() {
    const rpcUrl = process.env.REACT_APP_BSC_TESTNET_RPC || 'https://data-seed-prebsc-1-s1.binance.org:8545/';

    if (!process.env.PRIVATE_KEY) {
        console.error('❌ Falta PRIVATE_KEY en .env');
        process.exit(1);
    }

    const provider = new JsonRpcProvider(rpcUrl);
    const signer = new Wallet(process.env.PRIVATE_KEY, provider);

    console.log('🔍 DIAGNÓSTICO DEL SISTEMA VRF\n');
    console.log('🧑‍💼 Operator:', signer.address);

    const rngAddress = process.env.REACT_APP_RNG_CONTRACT_ADDRESS;
    const lotteryAddress = process.env.REACT_APP_LOTTERY_CONTRACT_ADDRESS;

    if (!rngAddress || !lotteryAddress) {
        console.error('❌ Faltan direcciones de contratos en .env');
        process.exit(1);
    }

    console.log('📍 RandomNumberGenerator:', rngAddress);
    console.log('📍 NexusLottery:', lotteryAddress);

    // Load ABIs
    const rngABI = JSON.parse(
        fs.readFileSync('./artifacts/src/contracts/solidity/RandomNumberGenerator.sol/RandomNumberGenerator.json', 'utf8')
    ).abi;

    const lotteryABI = JSON.parse(
        fs.readFileSync('./artifacts/src/contracts/solidity/NexusLottery.sol/NexusLottery.json', 'utf8')
    ).abi;

    const rng = new Contract(rngAddress, rngABI, provider);
    const lottery = new Contract(lotteryAddress, lotteryABI, provider);

    console.log('\n📊 ESTADO DEL RANDOM NUMBER GENERATOR:\n');

    try {
        // Check RNG configuration
        const keyHash = await rng.keyHash();
        const subscriptionId = await rng.subscriptionId();
        const callbackGasLimit = await rng.callbackGasLimit();
        const requestConfirmations = await rng.requestConfirmations();
        const latestRequestId = await rng.latestRequestId();
        const latestLotteryId = await rng.latestLotteryId();
        const randomResult = await rng.randomResult();
        const nexusLottery = await rng.nexusLottery();

        console.log('⚙️  Configuración VRF:');
        console.log('   keyHash:', keyHash === '0x0000000000000000000000000000000000000000000000000000000000000000' ? '❌ NO CONFIGURADO' : `✅ ${keyHash}`);
        console.log('   subscriptionId:', subscriptionId.toString() === '0' ? '❌ NO CONFIGURADO' : `✅ ${subscriptionId.toString()}`);
        console.log('   callbackGasLimit:', callbackGasLimit.toString());
        console.log('   requestConfirmations:', requestConfirmations.toString());
        console.log('   Lottery Address:', nexusLottery === '0x0000000000000000000000000000000000000000' ? '❌ NO CONFIGURADO' : `✅ ${nexusLottery}`);

        console.log('\n🎲 Estado de Aleatoriedad:');
        console.log('   Último Request ID:', latestRequestId.toString());
        console.log('   Última Lottery con números:', latestLotteryId.toString());
        console.log('   Resultado aleatorio:', randomResult.toString());

        // Check current lottery
        const currentId = await lottery.viewCurrentLotteryId();
        console.log('\n🎰 Estado de Lotería Actual:');
        console.log('   Current Lottery ID:', currentId.toString());
        console.log('   Latest Lottery con números generados:', latestLotteryId.toString());

        if (currentId.toString() === latestLotteryId.toString()) {
            console.log('\n✅ Los números YA FUERON GENERADOS para la lotería actual');
            console.log('   Puedes ejecutar: node scripts/draw-lottery.js');
        } else if (BigInt(currentId) > BigInt(latestLotteryId)) {
            console.log('\n⏳ ESPERANDO RESPUESTA DE CHAINLINK VRF');
            console.log('   La lotería', currentId.toString(), 'solicitó números aleatorios');
            console.log('   pero Chainlink aún no ha respondido.');
            console.log('\n💡 Acciones:');
            console.log('   1. Espera 2-5 minutos más');
            console.log('   2. Verifica tu suscripción en Chainlink VRF:');
            console.log('      https://vrf.chain.link/');
            console.log('   3. Verifica que el contrato RNG esté agregado como "consumer"');
            console.log('   4. Verifica que tengas LINK suficiente en la suscripción');
        }

        // Verify lottery status
        const lotteryData = await lottery.viewLottery(currentId);
        const status = Number(lotteryData.status);
        const statusNames = { 0: 'Pending', 1: 'Open', 2: 'Close', 3: 'Claimable' };
        console.log('\n📋 Estado de la Lotería #' + currentId.toString() + ':');
        console.log('   Status:', statusNames[status]);
        console.log('   Número final:', lotteryData.finalNumber.toString());
        console.log('   Tickets vendidos:', formatUnits(lotteryData.amountCollectedInUsdt, 18), 'USDT');

        // Configuration warnings
        console.log('\n⚠️  VERIFICACIONES:');
        const warnings = [];

        if (keyHash === '0x0000000000000000000000000000000000000000000000000000000000000000') {
            warnings.push('❌ keyHash NO está configurado - Ejecuta: rng.setKeyHash(...)');
        }
        if (subscriptionId.toString() === '0') {
            warnings.push('❌ subscriptionId NO está configurado - Ejecuta: rng.setSubscriptionId(...)');
        }
        if (nexusLottery.toLowerCase() !== lotteryAddress.toLowerCase()) {
            warnings.push('❌ La dirección de NexusLottery en RNG no coincide');
        }

        if (warnings.length === 0) {
            console.log('   ✅ Todas las configuraciones básicas están correctas');
        } else {
            warnings.forEach(w => console.log('  ', w));
        }

        console.log('\n📝 SIGUIENTE PASO:');
        if (currentId.toString() === latestLotteryId.toString()) {
            console.log('   node scripts/draw-lottery.js');
        } else {
            console.log('   Espera a que Chainlink VRF responda o revisa la configuración arriba');
        }

    } catch (error) {
        console.error('\n❌ Error al verificar estado:', error.message);
        throw error;
    }
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
