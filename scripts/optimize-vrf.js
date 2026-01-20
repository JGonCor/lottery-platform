import 'dotenv/config';
import { Wallet, Contract } from 'ethers';
import fs from 'fs';
import { makeProvider, assertChainId, getPrivateKeyForRole, txUrl } from './_shared.js';

async function main() {
    const { provider, net } = makeProvider();
    await assertChainId(provider, net.chainId);

    const privateKey = getPrivateKeyForRole('deployer'); // Solo el owner (deployer) puede cambiar esto
    const signer = new Wallet(privateKey, provider);

    console.log(`🌐 Network: ${net.network}`);
    console.log('🧑‍💼 Owner:', signer.address);

    let info;
    try {
        info = JSON.parse(fs.readFileSync('deployment-mainnet.json', 'utf8'));
    } catch (e) {
        console.error('❌ No se encontró deployment-mainnet.json');
        process.exit(1);
    }

    const rngAddress = info.rng;
    // ABI mínimo para setCallbackGasLimit
    const abi = [
        'function setCallbackGasLimit(uint32 _limit) external',
        'function callbackGasLimit() view returns (uint32)'
    ];

    const rng = new Contract(rngAddress, abi, signer);

    const currentLimit = await rng.callbackGasLimit();
    console.log(`\n⛽ Límite actual: ${currentLimit.toString()}`);

    // Nuevo límite: 200,000 suele ser suficiente para una sola palabra aleatoria y actualizar el estado
    // El costo estimado bajará proporcionalmente (de 500k a 200k es una rebaja del 60%)
    const NEW_LIMIT = 200000;

    if (currentLimit.toString() === NEW_LIMIT.toString()) {
        console.log('✅ El límite ya está optimizado.');
        return;
    }

    console.log(`📉 Reduciendo límite a: ${NEW_LIMIT}...`);

    const tx = await rng.setCallbackGasLimit(NEW_LIMIT);
    console.log('🔗 Tx Hash:', txUrl(net.explorerUrl, tx.hash));
    await tx.wait();

    console.log('✅ Límite actualizado exitosamente.');
    console.log('💡 Ahora la estimación de "Max Cost" en Chainlink debería bajar drásticamente.');
    console.log('   NOTA: Tendrás que cancelar la solicitud pendiente en Chainlink (si es posible) o simplemente ignorarla y lanzar una nueva si esa expira.');
}

main().catch(console.error);
