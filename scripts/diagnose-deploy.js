import 'dotenv/config';
import fs from 'fs';
import { makeProvider, assertChainId } from './_shared.js';

async function main() {
    const { provider, net } = makeProvider();
    await assertChainId(provider, net.chainId);

    console.log(`🌐 Network: ${net.network}`);
    console.log(`🔌 RPC URL: ${net.rpcUrl}`);

    // Check Artifact
    const artifactPath = './artifacts/src/contracts/solidity/RandomNumberGenerator.sol/RandomNumberGenerator.json';
    if (!fs.existsSync(artifactPath)) {
        console.error('❌ Artifact not found at:', artifactPath);
        return;
    }

    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    console.log('\n📦 Artifact Analysis:');

    if (!artifact.bytecode || artifact.bytecode === '0x') {
        console.error('❌ Bytecode is EMPTY!');
        return;
    }
    console.log(`✅ Bytecode present. Length: ${artifact.bytecode.length} chars`);

    if (!artifact.abi) {
        console.error('❌ ABI is missing!');
        return;
    }
    console.log(`✅ ABI present. Entries: ${artifact.abi.length}`);

    // Check Coordinator Address
    const V2_5_COORDINATOR = '0xd7f86b4b764835660eD49405F70650C16B7A20893a';
    console.log(`\n🔍 Checking Coordinator: ${V2_5_COORDINATOR}`);

    const code = await provider.getCode(V2_5_COORDINATOR);
    if (code === '0x') {
        console.error('❌ Coordinator address has NO CODE (is it correct for this network?)');
    } else {
        console.log(`✅ Coordinator exists on-chain. Code length: ${code.length}`);
    }

    console.log('\nℹ️ Advice:');
    console.log('If bytecode exists and coordinator exists, the error BUFFER_OVERRUN usually comes from Gas Estimation failing silently.');
    console.log('We will try setting a manual gasLimit in the deploy script.');
}

main().catch(console.error);
