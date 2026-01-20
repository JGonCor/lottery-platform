import 'dotenv/config';
import { Wallet, Contract, formatUnits } from 'ethers';
import fs from 'fs';
import { makeProvider, assertChainId, getPrivateKeyForRole, txUrl } from './_shared.js';

async function main() {
    const { provider, net } = makeProvider();
    await assertChainId(provider, net.chainId);

    const privateKey = getPrivateKeyForRole('operator');
    const signer = new Wallet(privateKey, provider);

    console.log(`🌐 Network: ${net.network}`);
    console.log('🧑‍💼 Operator:', signer.address);

    const lotteryAddress = process.env.REACT_APP_LOTTERY_CONTRACT_ADDRESS;
    if (!lotteryAddress) throw new Error('Missing REACT_APP_LOTTERY_CONTRACT_ADDRESS');

    // Load ABI
    const lotteryABI = JSON.parse(
        fs.readFileSync('./artifacts/src/contracts/solidity/NexusLottery.sol/NexusLottery.json', 'utf8')
    ).abi;
    const lottery = new Contract(lotteryAddress, lotteryABI, signer);

    const currentId = await lottery.viewCurrentLotteryId();
    console.log(`\n🎰 Lottery ID: ${currentId}`);

    // Check status
    const lotteryData = await lottery.viewLottery(currentId);
    if (Number(lotteryData.status) !== 2) { // 2 = Close
        console.error('❌ La lotería no está en estado Close. No se puede reintentar.');
        return;
    }

    console.log('🚀 Solicitando nuevo número aleatorio (Retry)...');
    console.log('   Esto usará el nuevo límite de gas (200k) si ya ejecutaste optimize-vrf.js');

    try {
        const tx = await lottery.retryRandomNumber(currentId);
        console.log('⛓️  Tx Hash:', txUrl(net.explorerUrl, tx.hash));
        await tx.wait();
        console.log('✅ Solicitud enviada. Espera 2-3 minutos y ejecuta draw-lottery.js');
    } catch (error) {
        if (error.message.includes('Retry too soon')) {
            console.error('❌ Demasiado pronto. Debes esperar 5 minutos entre intentos.');
        } else if (error.message.includes('Too many random requests')) {
            console.error('❌ Límite de intentos excedido (Max 5).');
        } else {
            console.error('❌ Error:', error.message || error);
        }
    }
}

main().catch(console.error);
