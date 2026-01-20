import 'dotenv/config';
import { Wallet, Contract, ContractFactory } from 'ethers';
import fs from 'fs';
import { makeProvider, assertChainId, getPrivateKeyForRole, txUrl } from './_shared.js';

/**
 * Script para desplegar un NUEVO RandomNumberGenerator
 * Compatible con VRF v2.5 y Pagos Nativos (BNB)
 */
async function main() {
    const { provider, net } = makeProvider();
    await assertChainId(provider, net.chainId);

    const privateKey = getPrivateKeyForRole('deployer');
    const signer = new Wallet(privateKey, provider);
    console.log(`🌐 Network: ${net.network} (chainId=${net.chainId})`);
    console.log('🧑‍💼 Deployer:', signer.address);

    const lotteryAddress = process.env.REACT_APP_LOTTERY_CONTRACT_ADDRESS;
    if (!lotteryAddress) {
        console.error('❌ REACT_APP_LOTTERY_CONTRACT_ADDRESS no configurada en .env');
        process.exit(1);
    }

    // --- CONFIGURACIÓN V2.5 (BSC MAINNET) ---
    const V2_5_COORDINATOR = '0xd7f86b4b764835660eD49405F70650C16B7A20893a';
    const V2_5_KEY_HASH = '0x114f3da0a805b6a67d6e9cd2ec746f7028f1b7376365af575cfea3550dd1aa04'; // 200 gwei
    const SUBSCRIPTION_ID = process.env.VRF_SUBSCRIPTION_ID || '97695095830911657045126817846247334062957248923498513716243855073012516363783';
    const GAS_LIMIT = 100000;
    // ----------------------------------------

    // Load Artifacts
    const rngArtifact = JSON.parse(
        fs.readFileSync('./artifacts/src/contracts/solidity/RandomNumberGenerator.sol/RandomNumberGenerator.json', 'utf8')
    );
    const lotteryArtifact = JSON.parse(
        fs.readFileSync('./artifacts/src/contracts/solidity/NexusLottery.sol/NexusLottery.json', 'utf8')
    );

    // 1. Deploy RNG
    console.log('\n🚀 Desplegando nuevo RandomNumberGenerator...');
    const factory = new ContractFactory(rngArtifact.abi, rngArtifact.bytecode, signer);
    const rng = await factory.deploy(V2_5_COORDINATOR);

    console.log('⏳ Esperando confirmación de despliegue...');
    await rng.waitForDeployment();
    const rngAddress = await rng.getAddress();
    console.log(`✅ Nuevo RNG desplegado en: ${rngAddress}`);
    console.log(`🔗 Ver en BSCScan: ${net.explorerUrl}/address/${rngAddress}`);

    // 2. Configure RNG (KeyHash, SubId, GasLimit, LotteryAddress)
    console.log('\n⚙️  Configurando RNG...');

    let tx = await rng.setKeyHash(V2_5_KEY_HASH);
    await tx.wait();
    console.log('   - KeyHash configurado.');

    tx = await rng.setSubscriptionId(SUBSCRIPTION_ID);
    await tx.wait();
    console.log('   - SubscriptionId configurado.');

    tx = await rng.setCallbackGasLimit(GAS_LIMIT);
    await tx.wait();
    console.log('   - GasLimit 100k configurado.');

    tx = await rng.setLotteryAddress(lotteryAddress);
    await tx.wait();
    console.log(`   - Lottery Address (${lotteryAddress}) vinculada.`);

    // 3. Update NexusLottery to use new RNG
    console.log('\n🔗 Conectando Lotería al nuevo RNG...');
    const lottery = new Contract(lotteryAddress, lotteryArtifact.abi, signer);

    try {
        tx = await lottery.changeRandomGenerator(rngAddress);
        console.log('   Tx de cambio ejecutada:', txUrl(net.explorerUrl, tx.hash));
        await tx.wait();
        console.log('✅ ¡Lotería actualizada exitosamente!');
    } catch (e) {
        console.error('❌ Error actualizando la Lotería:', e.message);
        console.error('   Asegúrate de que la cuenta deployer sea OWNER de la Lotería.');
    }

    console.log('\n🎉 ¡MIGRACIÓN COMPLETADA!');
    console.log('⚠️  IMPORTANTE:');
    console.log('   Ve ahora a vrf.chain.link y agrega este NUEVO contrato como "Consumer" en tu suscripción.');
    console.log(`   Consumer Address: ${rngAddress}`);
    console.log('   (Si no haces esto, el próximo sorteo fallará)');
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
