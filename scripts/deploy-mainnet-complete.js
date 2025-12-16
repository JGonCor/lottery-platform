import hre from "hardhat";
import fs from "fs";
import { Wallet, JsonRpcProvider, ContractFactory, formatEther } from "ethers";

async function main() {
  console.log("🚀 Desplegando NexusLottery + RNG (VRF v2) en BSC Mainnet...");
  console.log("=".repeat(50));

  const rpcUrl =
    process.env.BSC_MAINNET_RPC ||
    process.env.REACT_APP_BSC_MAINNET_RPC ||
    "";

  if (!rpcUrl) {
    console.error("❌ No se encontró URL RPC para mainnet. Define BSC_MAINNET_RPC en .env");
    process.exit(1);
  }
  if (!process.env.PRIVATE_KEY) {
    console.error("❌ Falta PRIVATE_KEY en .env");
    process.exit(1);
  }

  const provider = new JsonRpcProvider(rpcUrl);
  const deployer = new Wallet(process.env.PRIVATE_KEY, provider);

  console.log("📝 Deployer:", deployer.address);
  console.log("💰 Balance:", formatEther(await provider.getBalance(deployer.address)), "BNB");

  const USDT = process.env.USDT_TOKEN_MAINNET;
  if (!USDT) {
    console.error("❌ Falta USDT_TOKEN_MAINNET en .env (usar 0x55d398326f99059fF775485246999027B3197955 para BSC)");
    process.exit(1);
  }
  const VRF_COORDINATOR = process.env.VRF_COORDINATOR_MAINNET || "";
  const KEY_HASH = process.env.VRF_KEY_HASH_MAINNET || "";
  const SUBSCRIPTION_ID = process.env.VRF_SUBSCRIPTION_ID_MAINNET
    ? BigInt(process.env.VRF_SUBSCRIPTION_ID_MAINNET)
    : 0n;
  const CALLBACK_GAS_LIMIT = process.env.VRF_CALLBACK_GAS_LIMIT_MAINNET
    ? Number(process.env.VRF_CALLBACK_GAS_LIMIT_MAINNET)
    : 500000;

  if (!VRF_COORDINATOR || !KEY_HASH || !SUBSCRIPTION_ID) {
    console.error(
      "❌ Falta configuración VRF v2 (VRF_COORDINATOR_MAINNET, VRF_KEY_HASH_MAINNET, VRF_SUBSCRIPTION_ID_MAINNET)"
    );
    process.exit(1);
  }

  // 1) Deploy RNG (VRF v2)
  console.log("\n⏳ Desplegando RandomNumberGenerator (VRF v2)...");
  const RNGArtifact = await hre.artifacts.readArtifact("RandomNumberGenerator");
  const RNGFactory = new ContractFactory(RNGArtifact.abi, RNGArtifact.bytecode, deployer);
  const rng = await RNGFactory.deploy(VRF_COORDINATOR);
  await rng.waitForDeployment();
  const rngAddress = await rng.getAddress();
  console.log("✅ RNG:", rngAddress);

  await (await rng.setKeyHash(KEY_HASH)).wait();
  await (await rng.setSubscriptionId(SUBSCRIPTION_ID)).wait();
  await (await rng.setCallbackGasLimit(CALLBACK_GAS_LIMIT)).wait();

  // 2) Deploy NexusLottery
  console.log("\n⏳ Desplegando NexusLottery...");
  const LotteryArtifact = await hre.artifacts.readArtifact("NexusLottery");
  const LotteryFactory = new ContractFactory(LotteryArtifact.abi, LotteryArtifact.bytecode, deployer);
  const lottery = await LotteryFactory.deploy(USDT, rngAddress);
  await lottery.waitForDeployment();
  const lotteryAddress = await lottery.getAddress();
  console.log("✅ NexusLottery:", lotteryAddress);

  // Link RNG with Lottery
  await (await rng.setLotteryAddress(lotteryAddress)).wait();

  // Roles básicos al deployer (op/tres/injector)
  await (
    await lottery.setOperatorAndTreasuryAndInjectorAddresses(deployer.address, deployer.address, deployer.address)
  ).wait();

  // Guardar info y frontend env
  const network = await provider.getNetwork();
  const info = {
    network: "BSC Mainnet",
    chainId: Number(network.chainId),
    usdt: USDT,
    rng: rngAddress,
    lottery: lotteryAddress,
    deployer: deployer.address,
    time: new Date().toISOString()
  };
  fs.writeFileSync("deployment-mainnet.json", JSON.stringify(info, null, 2));
  try {
    fs.mkdirSync("config", { recursive: true });
    fs.writeFileSync(
      "config/frontend-mainnet.env",
      `REACT_APP_LOTTERY_CONTRACT_ADDRESS=${lotteryAddress}\n` +
      `REACT_APP_USDT_CONTRACT_ADDRESS=${USDT}\n` +
      `REACT_APP_NETWORK=mainnet\n` +
      `REACT_APP_CHAIN_ID=${info.chainId}\n`
    );
  } catch (e) {
    console.warn("⚠️ No se pudo escribir config/frontend-mainnet.env (opcional):", e?.message || e);
  }

  console.log("\n" + "=".repeat(50));
  console.log("🎉 Deployment en mainnet completo!");
  console.log("📄 deployment-mainnet.json generado");
  console.log("🔧 Actualiza tus variables en .env con las del archivo generado (o copia config/frontend-mainnet.env).");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});


