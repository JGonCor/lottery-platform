import 'dotenv/config';
import { Wallet, Contract } from 'ethers';
import fs from 'fs';
import { makeProvider, assertChainId, assertDeployed, getPrivateKeyForRole, txUrl } from './_shared.js';

/**
 * Script para actualizar la configuración del RandomNumberGenerator
 * Migra de VRF v2 (Legacy) a VRF v2.5 (Native Payment)
 * Actualiza: Coordinator, KeyHash y SubscriptionId
 */
async function main() {
    const { provider, net } = makeProvider();
    await assertChainId(provider, net.chainId);

    const privateKey = getPrivateKeyForRole('deployer');
    const signer = new Wallet(privateKey, provider);
    console.log(`🌐 Network: ${net.network} (chainId=${net.chainId})`);
    console.log('🧑‍💼 Owner/Admin:', signer.address);

    const rngAddress = process.env.REACT_APP_RNG_CONTRACT_ADDRESS;
    if (!rngAddress) {
        console.error('❌ REACT_APP_RNG_CONTRACT_ADDRESS no configurada en .env');
        process.exit(1);
    }
    console.log('📍 RandomNumberGenerator:', rngAddress);
    await assertDeployed(provider, rngAddress, 'RandomNumberGenerator');

    // Load ABI
    const rngABI = JSON.parse(
        fs.readFileSync('./artifacts/src/contracts/solidity/RandomNumberGenerator.sol/RandomNumberGenerator.json', 'utf8')
    ).abi;
    const rng = new Contract(rngAddress, rngABI, signer);

    // --- CONFIGURACIÓN V2.5 (BSC MAINNET) ---
    // Fuente oficial: https://docs.chain.link/vrf/v2-5/supported-networks#bnb-chain-mainnet
    const V2_5_COORDINATOR = '0xd691f04bc0C9a24Edb78af9E005Cf85768F694C9';
    // KeyHash opciones (menor gwei = menor costo LINK):
    // - 200 gwei: 0x130dba50ad435d4ecc214aad0d5820474137bd68e7e77724144f27c3c377d3d4 (MÁS BARATO)
    // - 500 gwei: 0xeb0f72532fed5c94b4caf7b49caf454b35a729608a441101b9269efb7efe2c6c
    // - 1000 gwei: 0xb94a4fdb12830e15846df59b27d7c5d92c9c24c10cf6ae49655681ba560848dd
    const V2_5_KEY_HASH = '0x130dba50ad435d4ecc214aad0d5820474137bd68e7e77724144f27c3c377d3d4'; // 200 gwei (más económico)
    const SUBSCRIPTION_ID = '97695095830911657045126817846247334062957248923498513716243855073012516363783'; // Del usuario
    // ----------------------------------------

    console.log('\n🔍 Verificando estado actual...');

    // 1. Update Coordinator
    try {
        // COORDINATOR is internal/public variable but set via setCoordinator (from Base)
        // We can check the public variable 'COORDINATOR'
        const currentCoord = await rng.COORDINATOR();
        if (currentCoord.toLowerCase() !== V2_5_COORDINATOR.toLowerCase()) {
            console.log(`\n🔄 Actualizando COORDINATOR...`);
            console.log(`   Actual: ${currentCoord}`);
            console.log(`   Nuevo:  ${V2_5_COORDINATOR}`);

            const tx = await rng.setCoordinator(V2_5_COORDINATOR);
            console.log('Chainlink V2.5 coordinator set tx:', txUrl(net.explorerUrl, tx.hash));
            await tx.wait();
            console.log('✅ Coordinator actualizado.');
        } else {
            console.log('✅ Coordinator ya está actualizado.');
        }
    } catch (e) {
        console.error('⚠️ No se pudo verificar/actualizar Coordinator:', e.message);
    }

    // 2. Update Key Hash
    try {
        const currentKeyHash = await rng.keyHash();
        if (currentKeyHash !== V2_5_KEY_HASH) {
            console.log(`\n🔄 Actualizando KEY HASH...`);
            console.log(`   Actual: ${currentKeyHash}`);
            console.log(`   Nuevo:  ${V2_5_KEY_HASH}`);

            const tx = await rng.setKeyHash(V2_5_KEY_HASH);
            console.log('Key Hash update tx:', txUrl(net.explorerUrl, tx.hash));
            await tx.wait();
            console.log('✅ Key Hash actualizado.');
        } else {
            console.log('✅ Key Hash ya está actualizado.');
        }
    } catch (e) {
        console.error('⚠️ Error actualizando Key Hash:', e.message);
    }

    // 3. Set Subscription ID (just in case it needs refresh or was wrong)
    try {
        const currentSubId = await rng.subscriptionId();
        if (currentSubId.toString() !== SUBSCRIPTION_ID) {
            console.log(`\n🔄 Actualizando SUBSCRIPTION ID...`);
            console.log(`   Actual: ${currentSubId.toString()}`);
            console.log(`   Nuevo:  ${SUBSCRIPTION_ID}`);

            const tx = await rng.setSubscriptionId(SUBSCRIPTION_ID);
            console.log('Subscription ID update tx:', txUrl(net.explorerUrl, tx.hash));
            await tx.wait();
            console.log('✅ Subscription ID actualizado.');
        } else {
            console.log('✅ Subscription ID ya es correcto.');
        }
    } catch (e) {
        console.error('⚠️ Error actualizando Subscription ID:', e.message);
    }

    console.log('\n🎉 ¡Configuración de VRF v2.5 completada!');
    console.log('Ahora el contrato usará el Coordinador v2.5 y el KeyHash correcto para pagar en BNB.');
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
