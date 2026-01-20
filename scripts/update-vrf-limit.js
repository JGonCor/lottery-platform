import 'dotenv/config';
import { Wallet, Contract } from 'ethers';
import fs from 'fs';
import { makeProvider, assertChainId, assertDeployed, getPrivateKeyForRole, txUrl } from './_shared.js';

/**
 * Script para actualizar el callbackGasLimit del RandomNumberGenerator
 * Reduce el requerimiento de balance mínimo en la suscripción de Chainlink VRF.
 */
async function main() {
    const { provider, net } = makeProvider();
    await assertChainId(provider, net.chainId);

    // Necesitamos el owner/deployer para llamar a funciones onlyOwner
    let privateKey;
    try {
        // Usamos 'deployer' o 'owner' si existe, usualmente es la misma cuenta que desplego
        privateKey = getPrivateKeyForRole('deployer');
    } catch (e) {
        console.error(`❌ ${e.message}`);
        console.error('   Necesitas la clave privada del OWNER del contrato para ejecutar este cambio.');
        process.exit(1);
    }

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

    // 1. Check current limit
    const currentLimit = await rng.callbackGasLimit();
    console.log('\n📊 Configuración actual:');
    console.log('   callbackGasLimit:', currentLimit.toString());

    const NEW_LIMIT = 100000;

    if (currentLimit.toString() === NEW_LIMIT.toString()) {
        console.log('\n✅ El límite ya está configurado en', NEW_LIMIT);
        console.log('   No se requieren cambios.');
        return;
    }

    // 2. Update limit
    console.log(`\n🚀 Actualizando límite a ${NEW_LIMIT}...`);

    try {
        const tx = await rng.setCallbackGasLimit(NEW_LIMIT);
        console.log('⛓️  Tx hash:', tx.hash);
        console.log('🔗 Ver en BSCScan:', txUrl(net.explorerUrl, tx.hash));
        console.log('⏳ Esperando confirmación...');

        const receipt = await tx.wait();
        console.log('✅ ¡Actualización exitosa!');
        console.log('   Block:', receipt.blockNumber);

        // 3. Verify
        const updatedLimit = await rng.callbackGasLimit();
        console.log('\n📊 Nuevo límite confirmado:', updatedLimit.toString());
        console.log('   Esto debería reducir el requerimiento de balance mínimo en tu suscripción VRF.');

    } catch (error) {
        console.error('\n❌ Error al actualizar:');
        if (error.reason) console.error('   Razón:', error.reason);
        console.error('   Mensaje:', error.message);

        if (error.message.includes('Ownable: caller is not the owner')) {
            console.error('\n   ⚠️  ERROR DE PERMISOS:');
            console.error('       La cuenta que estás usando NO es el owner del contrato.');
            console.error('       Verifica que PRIVATE_KEY_DEPLOYER en .env corresponda al owner.');
        }
        process.exit(1);
    }
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
