import hre from "hardhat";
import fs from 'fs';
import { Wallet, JsonRpcProvider, ContractFactory, formatEther } from 'ethers';

async function main() {
  console.log("🚀 Desplegando NexusLottery + RNG (VRF v2) en BSC Testnet...");
  console.log("=".repeat(50));

  const rpcUrl = process.env.BSC_TESTNET_RPC || process.env.REACT_APP_BSC_TESTNET_RPC || "";
  if (!rpcUrl) {
    console.error('❌ No se encontró URL RPC para testnet. Define BSC_TESTNET_RPC en .env');
    process.exit(1);
  }
  if (!process.env.PRIVATE_KEY) {
    console.error('❌ Falta PRIVATE_KEY en .env');
    process.exit(1);
  }

  const provider = new JsonRpcProvider(rpcUrl);
  const deployer = new Wallet(process.env.PRIVATE_KEY, provider);

  console.log("📝 Deployer:", deployer.address);
  console.log("💰 Balance:", formatEther(await provider.getBalance(deployer.address)), "BNB");

  const USDT = process.env.USDT_TOKEN_TESTNET;
  if (!USDT) {
    console.error('❌ Falta USDT_TOKEN_TESTNET en .env (usar 0x337610d27c682E347C9cD60BD4b3b107C9d34dDd para BSC Testnet)');
    process.exit(1);
  }
  const VRF_COORDINATOR = process.env.VRF_COORDINATOR_TESTNET || '';
  const KEY_HASH = process.env.VRF_KEY_HASH_TESTNET || '';
  const SUBSCRIPTION_ID = process.env.VRF_SUBSCRIPTION_ID_TESTNET ? BigInt(process.env.VRF_SUBSCRIPTION_ID_TESTNET) : 0n;
  const CALLBACK_GAS_LIMIT = process.env.VRF_CALLBACK_GAS_LIMIT ? Number(process.env.VRF_CALLBACK_GAS_LIMIT) : 500000;

  if (!VRF_COORDINATOR || !KEY_HASH || !SUBSCRIPTION_ID) {
    console.error('❌ Falta configuración VRF v2 (VRF_COORDINATOR_TESTNET, VRF_KEY_HASH_TESTNET, VRF_SUBSCRIPTION_ID_TESTNET)');
    process.exit(1);
  }

  // 1) Deploy RNG (VRF v2)
  console.log("\n⏳ Desplegando RandomNumberGenerator (VRF v2)...");
  const RNGArtifact = await hre.artifacts.readArtifact('RandomNumberGenerator');
  const RNGFactory = new ContractFactory(RNGArtifact.abi, RNGArtifact.bytecode, deployer);
  const rng = await RNGFactory.deploy(VRF_COORDINATOR);
  await rng.waitForDeployment();
  const rngAddress = await rng.getAddress();
  console.log('✅ RNG:', rngAddress);

  await (await rng.setKeyHash(KEY_HASH)).wait();
  await (await rng.setSubscriptionId(SUBSCRIPTION_ID)).wait();
  await (await rng.setCallbackGasLimit(CALLBACK_GAS_LIMIT)).wait();

  // 2) Deploy NexusLottery
  console.log("\n⏳ Desplegando NexusLottery...");
  const LotteryArtifact = await hre.artifacts.readArtifact('NexusLottery');
  const LotteryFactory = new ContractFactory(LotteryArtifact.abi, LotteryArtifact.bytecode, deployer);
  const lottery = await LotteryFactory.deploy(USDT, rngAddress);
  await lottery.waitForDeployment();
  const lotteryAddress = await lottery.getAddress();
  console.log('✅ NexusLottery:', lotteryAddress);

  // Link RNG with Lottery
  await (await rng.setLotteryAddress(lotteryAddress)).wait();

  // Roles básicos al deployer (op/tres/injector)
  await (await lottery.setOperatorAndTreasuryAndInjectorAddresses(
    deployer.address,
    deployer.address,
    deployer.address
  )).wait();

  // Guardar info y frontend env
  const network = await provider.getNetwork();
  const info = {
    network: 'BSC Testnet',
    chainId: Number(network.chainId),
    usdt: USDT,
    rng: rngAddress,
    lottery: lotteryAddress,
    deployer: deployer.address,
    time: new Date().toISOString(),
  };
  fs.writeFileSync('deployment-testnet.json', JSON.stringify(info, null, 2));
  try {
    fs.mkdirSync('config', { recursive: true });
    fs.writeFileSync('config/frontend-testnet.env',
      `REACT_APP_LOTTERY_CONTRACT_ADDRESS=${lotteryAddress}\nREACT_APP_USDT_CONTRACT_ADDRESS=${USDT}\nREACT_APP_NETWORK=testnet\nREACT_APP_CHAIN_ID=${info.chainId}\n`
    );
  } catch (e) {
    console.warn('⚠️ No se pudo escribir config/frontend-testnet.env (opcional):', e?.message || e);
  }

  console.log("\n" + "=".repeat(50));
  console.log("🎉 Deployment completo!");
  console.log("📄 deployment-testnet.json generado");
  console.log("🔧 Actualiza tus variables en .env con las del archivo generado (o copia el contenido de config/frontend-testnet.env si fue creado)");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
