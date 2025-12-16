import 'dotenv/config';
import { Wallet, JsonRpcProvider, Contract, parseUnits, formatUnits } from 'ethers';
import fs from 'fs';

// Start a new lottery round on NexusLottery
// Usage: node scripts/start-lottery.js

async function main() {
  const rpcUrl = process.env.BSC_TESTNET_RPC || process.env.REACT_APP_BSC_TESTNET_RPC || 'https://data-seed-prebsc-1-s1.binance.org:8545/';

  if (!process.env.PRIVATE_KEY) {
    console.error('❌ Falta PRIVATE_KEY en .env');
    process.exit(1);
  }

  const provider = new JsonRpcProvider(rpcUrl);
  const signer = new Wallet(process.env.PRIVATE_KEY, provider);

  console.log('🧑‍💼 Operator:', signer.address);
  console.log('💰 Balance:', formatUnits(await provider.getBalance(signer.address)), 'BNB');

  // Resolve lottery address
  const lotteryAddress = process.env.REACT_APP_LOTTERY_CONTRACT_ADDRESS || process.env.LOTTERY_ADDRESS;
  if (!lotteryAddress) {
    console.error('❌ Debes especificar REACT_APP_LOTTERY_CONTRACT_ADDRESS en .env');
    process.exit(1);
  }

  // Parameters
  const NOW = Math.floor(Date.now() / 1000);
  const HOURS = (n) => n * 60 * 60;
  const intervalSeconds = Number(process.env.LOTTERY_INTERVAL || 24 * 60 * 60);
  const endTime = NOW + intervalSeconds; // Debe ser > 4h y < 2d

  const ticketPriceUsdt = parseUnits(
    (process.env.TICKET_PRICE_USDT || '5').toString(),
    18
  );

  // MIN_DISCOUNT_DIVISOR = 300
  const discountDivisor = Number(process.env.DISCOUNT_DIVISOR || 300);

  // rewardsBreakdown: 6 posiciones (0..5). Reglas: sum([0..5]) = 10000.
  const rewardsOverride = process.env.REWARDS_BREAKDOWN
    ? process.env.REWARDS_BREAKDOWN.split(',').map((x) => Number(x.trim()))
    : null;
  const DEFAULT_REWARDS = [200, 300, 1000, 1500, 2000, 5000];
  const isValidRewards = (arr) =>
    Array.isArray(arr) &&
    arr.length === 6 &&
    arr.every((value) => Number.isFinite(value) && value >= 0) &&
    arr.reduce((a, b) => a + b, 0) === 10000;
  const rewardsBreakdown = isValidRewards(rewardsOverride) ? rewardsOverride : DEFAULT_REWARDS;

  const treasuryFee = Number(process.env.TREASURY_FEE || 1000); // 10%

  console.log('\n🎛️ Parámetros:');
  console.log('  lotteryAddress       :', lotteryAddress);
  console.log('  endTime              :', endTime, `(in ~${Math.round((endTime - NOW) / 3600)}h)`);
  console.log('  priceTicketInUsdt    :', formatUnits(ticketPriceUsdt, 18), 'USDT');
  console.log('  discountDivisor      :', discountDivisor);
  console.log('  rewardsBreakdown     :', rewardsBreakdown.join(','));
  console.log('  treasuryFee          :', treasuryFee);

  // Load ABI
  const lotteryABI = JSON.parse(fs.readFileSync('./artifacts/src/contracts/solidity/NexusLottery.sol/NexusLottery.json', 'utf8')).abi;
  const Lottery = new Contract(lotteryAddress, lotteryABI, signer);

  // Sanity checks (view functions)
  console.log('\n🔍 Verificando estado del contrato...');

  // Verificar si somos operador
  try {
    const operator = await Lottery.operatorAddress();
    const isOperator = operator.toLowerCase() === signer.address.toLowerCase();
    if (!isOperator) {
      console.error('❌ ERROR: Tu wallet no es el operador del contrato');
      console.error('   Tu wallet:', signer.address);
      console.error('   Operador:', operator);
      console.error('   Solo el operador puede iniciar loterías');
      process.exit(1);
    }
    console.log('✅ Eres el operador del contrato');
  } catch (err) {
    console.error('⚠️  No se pudo verificar el operador:', err.message);
  }

  const currentId = await Lottery.viewCurrentLotteryId();
  console.log('🔎 currentLotteryId:', currentId.toString());

  // Verificar si hay lotería activa
  if (currentId.toString() !== '0') {
    try {
      const lottery = await Lottery.viewLottery(currentId);
      const status = Number(lottery.status);
      const statusNames = { 0: 'Pending', 1: 'Open', 2: 'Close', 3: 'Claimable' };

      console.log('📋 Estado de la lotería actual:', statusNames[status] || 'Unknown');

      if (status === 1 || status === 2) {
        console.error('\n❌ ERROR: No puedes iniciar una nueva lotería');
        console.error('   La lotería actual está en estado:', statusNames[status]);
        console.error('   Debes esperar a que termine y se vuelva Claimable');
        console.error('   O ejecutar el sorteo si está en estado Close');
        process.exit(1);
      }

      if (status === 3) {
        console.log('✅ La lotería actual es Claimable - Puedes iniciar una nueva');
      }
    } catch (err) {
      console.warn('⚠️  No se pudo obtener información de la lotería:', err.message);
    }
  } else {
    console.log('✅ No hay lotería activa - Puedes iniciar una nueva');
  }

  // Validar intervalo de tiempo
  const hours = Math.round((endTime - NOW) / 3600);
  if (hours < 4) {
    console.error('❌ ERROR: El intervalo debe ser al menos 4 horas');
    console.error('   Intervalo actual:', hours, 'horas');
    process.exit(1);
  }
  if (hours > 48) {
    console.error('❌ ERROR: El intervalo no puede ser mayor a 48 horas');
    console.error('   Intervalo actual:', hours, 'horas');
    process.exit(1);
  }

  console.log('\n🚀 Enviando startLottery ...');
  try {
    const tx = await Lottery.startLottery(
      endTime,
      ticketPriceUsdt,
      discountDivisor,
      rewardsBreakdown,
      treasuryFee
    );
    console.log('⛓️  Tx hash:', tx.hash);
    console.log('🔗 Ver en BSCScan:', `https://testnet.bscscan.com/tx/${tx.hash}`);
    console.log('⏳ Esperando confirmación...');
    const receipt = await tx.wait();
    console.log('✅ Lotería iniciada exitosamente!');
    console.log('   Block:', receipt.blockNumber);
    console.log('   Gas usado:', receipt.gasUsed.toString());
    console.log('\n🎉 ¡La primera lotería está activa!');
    console.log('   Los usuarios ya pueden comprar tickets');
  } catch (error) {
    console.error('\n❌ Error al iniciar la lotería:');

    // Intentar decodificar el error
    if (error.reason) {
      console.error('   Razón:', error.reason);
    } else if (error.message) {
      console.error('   Mensaje:', error.message);

      // Errores comunes
      if (error.message.includes('Not time to start lottery')) {
        console.error('\n   💡 Solución: La lotería actual no está en estado Claimable');
        console.error('      Debes esperar a que termine o ejecutar el sorteo');
      } else if (error.message.includes('Lottery length outside of range')) {
        console.error('\n   💡 Solución: El intervalo debe estar entre 4h y 48h');
        console.error('      Actual:', hours, 'horas');
      } else if (error.message.includes('insufficient funds')) {
        console.error('\n   💡 Solución: No tienes suficiente BNB para pagar el gas');
        console.error('      Necesitas más BNB en tu wallet');
      } else if (error.message.includes('nonce')) {
        console.error('\n   💡 Solución: Problema con el nonce de la transacción');
        console.error('      Intenta de nuevo en unos segundos');
      }
    }

    if (error.data) {
      console.error('   Datos del error:', error.data);
    }

    throw error;
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

