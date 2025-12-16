/**
 * ⚠️ SCRIPT DE EMERGENCIA - NEXUS LOTTERY
 * 
 * Este script proporciona funciones de emergencia para situaciones críticas.
 * Solo debe ser ejecutado por el OWNER del contrato.
 * 
 * Funciones disponibles:
 * 1. Cerrar lotería de emergencia (forzar cierre)
 * 2. Cambiar operador rápidamente
 * 3. Transferir fondos de emergencia
 * 4. Cambiar treasury address
 * 5. Recuperar tokens enviados por error
 * 
 * USO:
 *   node scripts/emergency.js <acción> [parámetros]
 * 
 * ACCIONES:
 *   diagnose          - Diagnóstico completo del sistema
 *   change-operator   - Cambiar operador: node scripts/emergency.js change-operator <nueva_direccion>
 *   change-treasury   - Cambiar treasury: node scripts/emergency.js change-treasury <nueva_direccion>
 *   change-injector   - Cambiar injector: node scripts/emergency.js change-injector <nueva_direccion>
 *   change-all-roles  - Cambiar todos: node scripts/emergency.js change-all-roles <operator> <treasury> <injector>
 *   recover-tokens    - Recuperar tokens: node scripts/emergency.js recover-tokens <token_address> <amount>
 *   force-close       - Forzar cierre de lotería (requiere que endTime haya pasado)
 *   emergency-draw    - Ejecutar sorteo de emergencia
 *   check-balances    - Ver todos los balances relevantes
 */

import 'dotenv/config';
import { Wallet, JsonRpcProvider, Contract, formatUnits, parseUnits } from 'ethers';
import fs from 'fs';
import readline from 'readline';

// ============================================
// CONFIGURACIÓN
// ============================================

const getConfig = () => {
  const network = process.env.REACT_APP_NETWORK || 'testnet';
  const isMainnet = network === 'mainnet';

  return {
    network,
    isMainnet,
    rpcUrl: isMainnet
      ? process.env.BSC_MAINNET_RPC || process.env.REACT_APP_BSC_MAINNET_RPC || 'https://bsc-dataseed.binance.org/'
      : process.env.BSC_TESTNET_RPC || process.env.REACT_APP_BSC_TESTNET_RPC || 'https://data-seed-prebsc-1-s1.binance.org:8545/',
    chainId: isMainnet ? 56 : 97,
    explorerUrl: isMainnet ? 'https://bscscan.com' : 'https://testnet.bscscan.com',
    lotteryAddress: process.env.REACT_APP_LOTTERY_CONTRACT_ADDRESS || process.env.LOTTERY_ADDRESS,
    usdtAddress: process.env.REACT_APP_USDT_CONTRACT_ADDRESS || process.env.USDT_ADDRESS,
  };
};

// ============================================
// COLORES PARA CONSOLA
// ============================================

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
};

const log = (msg, color = 'reset') => console.log(`${colors[color]}${msg}${colors.reset}`);
const logError = (msg) => log(`❌ ${msg}`, 'red');
const logSuccess = (msg) => log(`✅ ${msg}`, 'green');
const logWarning = (msg) => log(`⚠️  ${msg}`, 'yellow');
const logInfo = (msg) => log(`ℹ️  ${msg}`, 'cyan');

const printBanner = () => {
  console.log('\n' + '='.repeat(70));
  log('  ⚠️  NEXUS LOTTERY - SCRIPT DE EMERGENCIA ⚠️', 'red');
  console.log('='.repeat(70));
  logWarning('Este script solo debe ser usado por el OWNER del contrato');
  logWarning('Todas las acciones son irreversibles en blockchain');
  console.log('='.repeat(70) + '\n');
};

// ============================================
// UTILIDADES
// ============================================

const askQuestion = (question) => {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
};

const confirmAction = async (actionName) => {
  logWarning(`Estás a punto de ejecutar: ${actionName}`);
  const confirm = await askQuestion(`\n¿Confirmas esta acción? (escribe "CONFIRMAR" para continuar): `);
  return confirm === 'CONFIRMAR';
};

const isValidAddress = (address) => {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
};

const loadContracts = async () => {
  const config = getConfig();

  if (!process.env.PRIVATE_KEY) {
    throw new Error('PRIVATE_KEY no está configurada en .env');
  }

  if (!config.lotteryAddress) {
    throw new Error('LOTTERY_ADDRESS no está configurada en .env');
  }

  const provider = new JsonRpcProvider(config.rpcUrl);
  const wallet = new Wallet(process.env.PRIVATE_KEY, provider);

  // Cargar ABI
  let lotteryABI;
  try {
    const artifact = JSON.parse(
      fs.readFileSync('./artifacts/src/contracts/solidity/NexusLottery.sol/NexusLottery.json', 'utf8')
    );
    lotteryABI = artifact.abi;
  } catch (e) {
    throw new Error('No se pudo cargar el ABI del contrato. Ejecuta: npx hardhat compile');
  }

  const lottery = new Contract(config.lotteryAddress, lotteryABI, wallet);

  // Verificar que somos el owner
  const owner = await lottery.owner();
  const isOwner = owner.toLowerCase() === wallet.address.toLowerCase();

  if (!isOwner) {
    logError('Tu wallet NO es el owner del contrato');
    logInfo(`Tu wallet: ${wallet.address}`);
    logInfo(`Owner del contrato: ${owner}`);
    throw new Error('Solo el owner puede ejecutar acciones de emergencia');
  }

  return {
    provider,
    wallet,
    lottery,
    config,
  };
};

// ============================================
// ACCIONES DE EMERGENCIA
// ============================================

/**
 * Diagnóstico completo del sistema
 */
const diagnose = async () => {
  log('\n📊 DIAGNÓSTICO COMPLETO DEL SISTEMA\n', 'bright');

  const { wallet, lottery, provider, config } = await loadContracts();

  logInfo(`Red: ${config.network} (Chain ID: ${config.chainId})`);
  logInfo(`Wallet: ${wallet.address}`);
  logInfo(`Contrato Lottery: ${config.lotteryAddress}`);

  // Balance del wallet
  const bnbBalance = await provider.getBalance(wallet.address);
  logInfo(`Balance BNB: ${formatUnits(bnbBalance, 18)} BNB`);

  // Información del contrato
  const owner = await lottery.owner();
  const operator = await lottery.operatorAddress();
  const treasury = await lottery.treasuryAddress();
  const injector = await lottery.injectorAddress();
  const currentId = await lottery.currentLotteryId();

  log('\n🔑 ROLES DEL CONTRATO:', 'cyan');
  console.log(`  Owner:     ${owner}`);
  console.log(`  Operator:  ${operator}`);
  console.log(`  Treasury:  ${treasury}`);
  console.log(`  Injector:  ${injector}`);

  // Estado de la lotería
  log('\n🎰 ESTADO DE LA LOTERÍA:', 'cyan');
  console.log(`  ID Actual: ${currentId.toString()}`);

  if (currentId > 0n) {
    const lotteryData = await lottery.viewLottery(currentId);
    const status = Number(lotteryData.status);
    const statusNames = { 0: 'Pending', 1: 'Open', 2: 'Close', 3: 'Claimable' };

    const endTime = Number(lotteryData.endTime);
    const latestBlock = await provider.getBlock('latest');
    const blockTimestamp = latestBlock.timestamp;
    const hasEnded = blockTimestamp >= endTime;

    console.log(`  Estado: ${statusNames[status]}`);
    console.log(`  End Time: ${new Date(endTime * 1000).toISOString()}`);
    console.log(`  ¿Expiró?: ${hasEnded ? 'SÍ' : 'NO'}`);
    console.log(`  USDT Recaudado: ${formatUnits(lotteryData.amountCollectedInUsdt, 18)} USDT`);
    console.log(`  Tickets vendidos: ${(Number(lotteryData.firstTicketIdNextLottery) - Number(lotteryData.firstTicketId))}`);
  }

  // Balance del contrato de USDT
  if (config.usdtAddress) {
    const usdtABI = JSON.parse(fs.readFileSync('./src/contracts/TokenABI.json', 'utf8'));
    const usdt = new Contract(config.usdtAddress, usdtABI, provider);
    const contractUsdtBalance = await usdt.balanceOf(config.lotteryAddress);
    log('\n💰 BALANCES:', 'cyan');
    console.log(`  USDT en contrato: ${formatUnits(contractUsdtBalance, 18)} USDT`);
  }

  logSuccess('\nDiagnóstico completado');
};

/**
 * Cambiar operador
 */
const changeOperator = async (newOperator) => {
  if (!isValidAddress(newOperator)) {
    throw new Error('Dirección de operador inválida');
  }

  const { lottery, config } = await loadContracts();

  const currentOperator = await lottery.operatorAddress();
  const treasury = await lottery.treasuryAddress();
  const injector = await lottery.injectorAddress();

  log('\n🔄 CAMBIO DE OPERADOR', 'bright');
  logInfo(`Operador actual: ${currentOperator}`);
  logInfo(`Nuevo operador: ${newOperator}`);

  if (!await confirmAction('CAMBIO DE OPERADOR')) {
    logWarning('Operación cancelada');
    return;
  }

  logInfo('Enviando transacción...');
  const tx = await lottery.setOperatorAndTreasuryAndInjectorAddresses(newOperator, treasury, injector);
  logInfo(`Tx: ${config.explorerUrl}/tx/${tx.hash}`);

  await tx.wait();
  logSuccess('Operador cambiado exitosamente');
};

/**
 * Cambiar treasury
 */
const changeTreasury = async (newTreasury) => {
  if (!isValidAddress(newTreasury)) {
    throw new Error('Dirección de treasury inválida');
  }

  const { lottery, config } = await loadContracts();

  const operator = await lottery.operatorAddress();
  const currentTreasury = await lottery.treasuryAddress();
  const injector = await lottery.injectorAddress();

  log('\n🔄 CAMBIO DE TREASURY', 'bright');
  logInfo(`Treasury actual: ${currentTreasury}`);
  logInfo(`Nuevo treasury: ${newTreasury}`);

  if (!await confirmAction('CAMBIO DE TREASURY')) {
    logWarning('Operación cancelada');
    return;
  }

  logInfo('Enviando transacción...');
  const tx = await lottery.setOperatorAndTreasuryAndInjectorAddresses(operator, newTreasury, injector);
  logInfo(`Tx: ${config.explorerUrl}/tx/${tx.hash}`);

  await tx.wait();
  logSuccess('Treasury cambiado exitosamente');
};

/**
 * Cambiar injector
 */
const changeInjector = async (newInjector) => {
  if (!isValidAddress(newInjector)) {
    throw new Error('Dirección de injector inválida');
  }

  const { lottery, config } = await loadContracts();

  const operator = await lottery.operatorAddress();
  const treasury = await lottery.treasuryAddress();
  const currentInjector = await lottery.injectorAddress();

  log('\n🔄 CAMBIO DE INJECTOR', 'bright');
  logInfo(`Injector actual: ${currentInjector}`);
  logInfo(`Nuevo injector: ${newInjector}`);

  if (!await confirmAction('CAMBIO DE INJECTOR')) {
    logWarning('Operación cancelada');
    return;
  }

  logInfo('Enviando transacción...');
  const tx = await lottery.setOperatorAndTreasuryAndInjectorAddresses(operator, treasury, newInjector);
  logInfo(`Tx: ${config.explorerUrl}/tx/${tx.hash}`);

  await tx.wait();
  logSuccess('Injector cambiado exitosamente');
};

/**
 * Cambiar todos los roles
 */
const changeAllRoles = async (newOperator, newTreasury, newInjector) => {
  if (!isValidAddress(newOperator) || !isValidAddress(newTreasury) || !isValidAddress(newInjector)) {
    throw new Error('Una o más direcciones son inválidas');
  }

  const { lottery, config } = await loadContracts();

  const currentOperator = await lottery.operatorAddress();
  const currentTreasury = await lottery.treasuryAddress();
  const currentInjector = await lottery.injectorAddress();

  log('\n🔄 CAMBIO DE TODOS LOS ROLES', 'bright');
  console.log('\nRoles actuales:');
  console.log(`  Operator: ${currentOperator}`);
  console.log(`  Treasury: ${currentTreasury}`);
  console.log(`  Injector: ${currentInjector}`);

  console.log('\nNuevos roles:');
  console.log(`  Operator: ${newOperator}`);
  console.log(`  Treasury: ${newTreasury}`);
  console.log(`  Injector: ${newInjector}`);

  if (!await confirmAction('CAMBIO DE TODOS LOS ROLES')) {
    logWarning('Operación cancelada');
    return;
  }

  logInfo('Enviando transacción...');
  const tx = await lottery.setOperatorAndTreasuryAndInjectorAddresses(newOperator, newTreasury, newInjector);
  logInfo(`Tx: ${config.explorerUrl}/tx/${tx.hash}`);

  await tx.wait();
  logSuccess('Todos los roles cambiados exitosamente');
};

/**
 * Recuperar tokens enviados por error
 */
const recoverTokens = async (tokenAddress, amount) => {
  if (!isValidAddress(tokenAddress)) {
    throw new Error('Dirección de token inválida');
  }

  const { lottery, config, provider } = await loadContracts();

  // Verificar que no sea el token USDT de la lotería
  const usdtToken = await lottery.usdtToken();
  if (tokenAddress.toLowerCase() === usdtToken.toLowerCase()) {
    throw new Error('No puedes recuperar el token USDT del contrato. Esos fondos pertenecen a los usuarios.');
  }

  // Verificar balance del token
  const tokenABI = JSON.parse(fs.readFileSync('./src/contracts/TokenABI.json', 'utf8'));
  const token = new Contract(tokenAddress, tokenABI, provider);

  const balance = await token.balanceOf(config.lotteryAddress);
  const symbol = await token.symbol().catch(() => 'UNKNOWN');
  const decimals = await token.decimals().catch(() => 18);

  log('\n💰 RECUPERAR TOKENS', 'bright');
  logInfo(`Token: ${symbol} (${tokenAddress})`);
  logInfo(`Balance en contrato: ${formatUnits(balance, decimals)} ${symbol}`);
  logInfo(`Cantidad a recuperar: ${amount} ${symbol}`);

  const amountWei = parseUnits(amount.toString(), Number(decimals));

  if (amountWei > balance) {
    throw new Error(`Balance insuficiente. Disponible: ${formatUnits(balance, decimals)} ${symbol}`);
  }

  if (!await confirmAction(`RECUPERAR ${amount} ${symbol}`)) {
    logWarning('Operación cancelada');
    return;
  }

  logInfo('Enviando transacción...');
  const tx = await lottery.recoverWrongTokens(tokenAddress, amountWei);
  logInfo(`Tx: ${config.explorerUrl}/tx/${tx.hash}`);

  await tx.wait();
  logSuccess(`${amount} ${symbol} recuperados exitosamente`);
};

/**
 * Forzar cierre de lotería
 */
const forceClose = async () => {
  const { lottery, provider, config, wallet } = await loadContracts();

  const currentId = await lottery.currentLotteryId();
  if (currentId === 0n) {
    throw new Error('No hay lotería activa');
  }

  const lotteryData = await lottery.viewLottery(currentId);
  const status = Number(lotteryData.status);
  const statusNames = { 0: 'Pending', 1: 'Open', 2: 'Close', 3: 'Claimable' };

  log('\n🔒 FORZAR CIERRE DE LOTERÍA', 'bright');
  logInfo(`Lotería ID: ${currentId.toString()}`);
  logInfo(`Estado actual: ${statusNames[status]}`);

  if (status !== 1) {
    throw new Error(`La lotería no está en estado Open (actual: ${statusNames[status]})`);
  }

  const endTime = Number(lotteryData.endTime);
  const latestBlock = await provider.getBlock('latest');
  const blockTimestamp = latestBlock.timestamp;

  if (blockTimestamp < endTime) {
    const timeRemaining = endTime - blockTimestamp;
    const hoursLeft = Math.floor(timeRemaining / 3600);
    const minutesLeft = Math.floor((timeRemaining % 3600) / 60);
    throw new Error(`La lotería aún no ha terminado. Tiempo restante: ${hoursLeft}h ${minutesLeft}m`);
  }

  // Verificar si somos operador
  const operator = await lottery.operatorAddress();
  const isOperator = operator.toLowerCase() === wallet.address.toLowerCase();

  if (!isOperator) {
    logWarning('Tu wallet no es el operador. Necesitas ser operador para cerrar la lotería.');
    logInfo('Puedes cambiar el operador primero usando: node scripts/emergency.js change-operator <tu_direccion>');
    return;
  }

  if (!await confirmAction('CERRAR LOTERÍA')) {
    logWarning('Operación cancelada');
    return;
  }

  logInfo('Enviando transacción de cierre...');
  const tx = await lottery.closeLottery(currentId);
  logInfo(`Tx: ${config.explorerUrl}/tx/${tx.hash}`);

  await tx.wait();
  logSuccess('Lotería cerrada exitosamente');
  logInfo('Ahora debes ejecutar el sorteo: node scripts/draw-lottery.js');
};

/**
 * Ejecutar sorteo de emergencia
 */
const emergencyDraw = async () => {
  const { lottery, config, wallet } = await loadContracts();

  const currentId = await lottery.currentLotteryId();
  if (currentId === 0n) {
    throw new Error('No hay lotería activa');
  }

  const lotteryData = await lottery.viewLottery(currentId);
  const status = Number(lotteryData.status);
  const statusNames = { 0: 'Pending', 1: 'Open', 2: 'Close', 3: 'Claimable' };

  log('\n🎲 SORTEO DE EMERGENCIA', 'bright');
  logInfo(`Lotería ID: ${currentId.toString()}`);
  logInfo(`Estado actual: ${statusNames[status]}`);

  if (status !== 2) {
    throw new Error(`La lotería no está en estado Close (actual: ${statusNames[status]}). Primero usa: node scripts/emergency.js force-close`);
  }

  // Verificar si somos operador
  const operator = await lottery.operatorAddress();
  const isOperator = operator.toLowerCase() === wallet.address.toLowerCase();

  if (!isOperator) {
    logWarning('Tu wallet no es el operador. Necesitas ser operador para ejecutar el sorteo.');
    logInfo('Puedes cambiar el operador primero usando: node scripts/emergency.js change-operator <tu_direccion>');
    return;
  }

  log('\n⚠️  ADVERTENCIA:', 'yellow');
  logWarning('El sorteo de emergencia distribuirá los premios y moverá fondos no ganados al treasury.');
  logWarning('Esta acción es IRREVERSIBLE.');

  if (!await confirmAction('SORTEO DE EMERGENCIA')) {
    logWarning('Operación cancelada');
    return;
  }

  logInfo('Enviando transacción de sorteo...');
  const tx = await lottery.drawFinalNumberAndMakeLotteryClaimable(currentId, false);
  logInfo(`Tx: ${config.explorerUrl}/tx/${tx.hash}`);

  await tx.wait();

  // Obtener resultado
  const updatedData = await lottery.viewLottery(currentId);
  const finalNumber = updatedData.finalNumber.toString();

  logSuccess('Sorteo completado exitosamente');
  log('\n🎉 RESULTADO:', 'green');
  console.log(`  Número ganador: ${finalNumber}`);
  console.log(`  Estado: Claimable`);

  logInfo('\nLos ganadores ya pueden reclamar sus premios.');
  logInfo('Puedes iniciar una nueva lotería con: node scripts/start-lottery.js');
};

/**
 * Ver balances relevantes
 */
const checkBalances = async () => {
  const { wallet, lottery, provider, config } = await loadContracts();

  log('\n💰 BALANCES DEL SISTEMA', 'bright');

  // Balance de la wallet del owner
  const ownerBnb = await provider.getBalance(wallet.address);
  console.log(`\n👤 Wallet del Owner (${wallet.address}):`);
  console.log(`   BNB: ${formatUnits(ownerBnb, 18)}`);

  // Balance del contrato
  const contractBnb = await provider.getBalance(config.lotteryAddress);
  console.log(`\n📜 Contrato Lottery (${config.lotteryAddress}):`);
  console.log(`   BNB: ${formatUnits(contractBnb, 18)}`);

  // USDT
  if (config.usdtAddress) {
    const usdtABI = JSON.parse(fs.readFileSync('./src/contracts/TokenABI.json', 'utf8'));
    const usdt = new Contract(config.usdtAddress, usdtABI, provider);

    const ownerUsdt = await usdt.balanceOf(wallet.address);
    const contractUsdt = await usdt.balanceOf(config.lotteryAddress);

    console.log(`   USDT en owner: ${formatUnits(ownerUsdt, 18)}`);
    console.log(`   USDT en contrato: ${formatUnits(contractUsdt, 18)}`);
  }

  // Treasury
  const treasury = await lottery.treasuryAddress();
  const treasuryBnb = await provider.getBalance(treasury);
  console.log(`\n🏦 Treasury (${treasury}):`);
  console.log(`   BNB: ${formatUnits(treasuryBnb, 18)}`);

  if (config.usdtAddress) {
    const usdtABI = JSON.parse(fs.readFileSync('./src/contracts/TokenABI.json', 'utf8'));
    const usdt = new Contract(config.usdtAddress, usdtABI, provider);
    const treasuryUsdt = await usdt.balanceOf(treasury);
    console.log(`   USDT: ${formatUnits(treasuryUsdt, 18)}`);
  }

  logSuccess('\nConsulta de balances completada');
};

/**
 * Mostrar ayuda
 */
const showHelp = () => {
  printBanner();

  console.log('USO: node scripts/emergency.js <acción> [parámetros]\n');

  console.log('ACCIONES DISPONIBLES:\n');

  console.log('  diagnose');
  console.log('    Muestra diagnóstico completo del sistema\n');

  console.log('  change-operator <nueva_direccion>');
  console.log('    Cambia el operador del contrato\n');

  console.log('  change-treasury <nueva_direccion>');
  console.log('    Cambia la dirección del treasury\n');

  console.log('  change-injector <nueva_direccion>');
  console.log('    Cambia la dirección del injector\n');

  console.log('  change-all-roles <operator> <treasury> <injector>');
  console.log('    Cambia todos los roles de una vez\n');

  console.log('  recover-tokens <token_address> <amount>');
  console.log('    Recupera tokens enviados por error al contrato\n');

  console.log('  force-close');
  console.log('    Fuerza el cierre de la lotería actual (requiere que endTime haya pasado)\n');

  console.log('  emergency-draw');
  console.log('    Ejecuta el sorteo de emergencia\n');

  console.log('  check-balances');
  console.log('    Muestra todos los balances relevantes\n');

  console.log('EJEMPLOS:\n');
  console.log('  node scripts/emergency.js diagnose');
  console.log('  node scripts/emergency.js change-operator 0x1234567890abcdef...');
  console.log('  node scripts/emergency.js recover-tokens 0xTokenAddress 100');
  console.log('  node scripts/emergency.js force-close');
};

// ============================================
// MAIN
// ============================================

const main = async () => {
  const args = process.argv.slice(2);
  const action = args[0]?.toLowerCase();

  if (!action || action === 'help' || action === '--help' || action === '-h') {
    showHelp();
    return;
  }

  printBanner();

  try {
    switch (action) {
      case 'diagnose':
        await diagnose();
        break;

      case 'change-operator':
        if (!args[1]) throw new Error('Falta dirección del nuevo operador');
        await changeOperator(args[1]);
        break;

      case 'change-treasury':
        if (!args[1]) throw new Error('Falta dirección del nuevo treasury');
        await changeTreasury(args[1]);
        break;

      case 'change-injector':
        if (!args[1]) throw new Error('Falta dirección del nuevo injector');
        await changeInjector(args[1]);
        break;

      case 'change-all-roles':
        if (!args[1] || !args[2] || !args[3]) {
          throw new Error('Faltan direcciones. Uso: change-all-roles <operator> <treasury> <injector>');
        }
        await changeAllRoles(args[1], args[2], args[3]);
        break;

      case 'recover-tokens':
        if (!args[1] || !args[2]) {
          throw new Error('Faltan parámetros. Uso: recover-tokens <token_address> <amount>');
        }
        await recoverTokens(args[1], args[2]);
        break;

      case 'force-close':
        await forceClose();
        break;

      case 'emergency-draw':
        await emergencyDraw();
        break;

      case 'check-balances':
        await checkBalances();
        break;

      default:
        logError(`Acción desconocida: ${action}`);
        showHelp();
        process.exit(1);
    }
  } catch (error) {
    logError(error.message || error);
    if (error.data) {
      console.error('Datos del error:', error.data);
    }
    process.exit(1);
  }
};

main().catch((error) => {
  console.error('Error fatal:', error);
  process.exit(1);
});

