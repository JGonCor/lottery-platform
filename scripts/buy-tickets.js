import 'dotenv/config';
import { Wallet, JsonRpcProvider, Contract, parseUnits, formatUnits } from 'ethers';
import fs from 'fs';
import readline from 'readline';

/**
 * Script para comprar tickets en la lotería (Testnet)
 * 
 * Características:
 * - Analiza el balance de la wallet (owner)
 * - Verifica el estado de la lotería actual
 * - Calcula cuántos tickets se pueden comprar (máximo 100 por transacción)
 * - Calcula el precio con descuento automático
 * - Verifica y solicita aprobación de USDT si es necesario
 * - Pregunta antes de realizar la compra
 * - Maneja todos los casos posibles de error
 * 
 * Uso: node scripts/buy-tickets.js [cantidad]
 * Ejemplo: node scripts/buy-tickets.js 10
 * Si no se especifica cantidad, el script analizará y sugerirá
 */

// Función para leer input del usuario
const askQuestion = (question) => {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
    });

    return new Promise((resolve) => {
        rl.question(question, (answer) => {
            rl.close();
            resolve(answer);
        });
    });
};

// Función para generar números de tickets con estrategia sistemática
// Los 2 primeros dígitos cubren todas las combinaciones posibles (00-99)
// Los 4 últimos dígitos son aleatorios
// Esto garantiza al menos un ganador en el tier de 2 aciertos
const generateTicketNumber = (index) => {
    // Los 2 primeros dígitos se asignan secuencialmente según el index
    // index 0 -> '00', index 1 -> '01', ..., index 99 -> '99'
    // Si index >= 100, se repite el ciclo
    const firstTwoDigits = (index % 100).toString().padStart(2, '0');

    // Los 4 últimos dígitos son aleatorios
    let lastFourDigits = '';
    for (let i = 0; i < 4; i++) {
        lastFourDigits += Math.floor(Math.random() * 10).toString();
    }

    // Formato: 1XXXXXX (entre 1000000 y 1999999)
    return parseInt('1' + firstTwoDigits + lastFourDigits, 10);
};

async function main() {
    console.log('🎰 Script de Compra de Tickets - Testnet\n');
    console.log('═'.repeat(60));

    // === CONFIGURACIÓN INICIAL ===
    const rpcUrl = process.env.BSC_TESTNET_RPC || process.env.REACT_APP_BSC_TESTNET_RPC || 'https://data-seed-prebsc-1-s1.binance.org:8545/';

    if (!process.env.PRIVATE_KEY) {
        console.error('❌ ERROR: Falta PRIVATE_KEY en .env');
        console.error('   Necesitas configurar tu private key para poder comprar tickets');
        process.exit(1);
    }

    const provider = new JsonRpcProvider(rpcUrl);
    const wallet = new Wallet(process.env.PRIVATE_KEY, provider);

    console.log('👛 Wallet del Comprador:');
    console.log('   Dirección:', wallet.address);

    // Verificar balance de BNB para gas
    const bnbBalance = await provider.getBalance(wallet.address);
    const bnbFormatted = formatUnits(bnbBalance, 18);
    console.log('   Balance BNB:', bnbFormatted, 'BNB');

    if (parseFloat(bnbFormatted) < 0.01) {
        console.error('\n❌ ERROR: Balance de BNB insuficiente para pagar gas');
        console.error('   Necesitas al menos 0.01 BNB en tu wallet');
        console.error('   Consigue BNB de testnet en: https://testnet.bnbchain.org/faucet-smart');
        process.exit(1);
    }

    // === CARGAR CONTRATOS ===
    const lotteryAddress = process.env.REACT_APP_LOTTERY_CONTRACT_ADDRESS || process.env.LOTTERY_ADDRESS;
    const usdtAddress = process.env.REACT_APP_USDT_CONTRACT_ADDRESS || process.env.USDT_ADDRESS;

    if (!lotteryAddress) {
        console.error('❌ ERROR: Falta REACT_APP_LOTTERY_CONTRACT_ADDRESS en .env');
        process.exit(1);
    }

    if (!usdtAddress) {
        console.error('❌ ERROR: Falta REACT_APP_USDT_CONTRACT_ADDRESS en .env');
        process.exit(1);
    }

    console.log('\n📋 Contratos:');
    console.log('   Lottery:', lotteryAddress);
    console.log('   USDT:', usdtAddress);

    // Cargar ABIs
    const lotteryABI = JSON.parse(fs.readFileSync('./artifacts/src/contracts/solidity/NexusLottery.sol/NexusLottery.json', 'utf8')).abi;
    const usdtABI = JSON.parse(fs.readFileSync('./src/contracts/TokenABI.json', 'utf8'));

    const Lottery = new Contract(lotteryAddress, lotteryABI, wallet);
    const USDT = new Contract(usdtAddress, usdtABI, wallet);

    console.log('\n═'.repeat(60));

    // === VERIFICAR ESTADO DE LA LOTERÍA ===
    console.log('\n🔍 Analizando estado de la lotería...\n');

    const currentLotteryId = await Lottery.viewCurrentLotteryId();
    console.log('📊 ID de Lotería Actual:', currentLotteryId.toString());

    if (currentLotteryId.toString() === '0') {
        console.error('\n❌ ERROR: No hay lotería activa');
        console.error('   Espera a que el operador inicie una nueva lotería');
        process.exit(1);
    }

    const lottery = await Lottery.viewLottery(currentLotteryId);
    const status = Number(lottery.status);
    const statusNames = { 0: 'Pending', 1: 'Open', 2: 'Close', 3: 'Claimable' };

    console.log('📌 Estado de la Lotería:', statusNames[status] || 'Unknown');

    if (status !== 1) {
        console.error('\n❌ ERROR: La lotería no está abierta para compras');
        console.error('   Estado actual:', statusNames[status]);
        if (status === 0) console.error('   La lotería aún no ha comenzado');
        if (status === 2) console.error('   La lotería ya cerró, esperando sorteo');
        if (status === 3) console.error('   La lotería finalizó, espera una nueva');
        process.exit(1);
    }

    const endTime = Number(lottery.endTime);
    const now = Math.floor(Date.now() / 1000);
    const timeRemaining = endTime - now;

    if (timeRemaining <= 0) {
        console.error('\n❌ ERROR: La lotería ya expiró');
        console.error('   Espera a que el operador cierre esta lotería e inicie una nueva');
        process.exit(1);
    }

    const hoursRemaining = Math.floor(timeRemaining / 3600);
    const minutesRemaining = Math.floor((timeRemaining % 3600) / 60);
    console.log('⏱️  Tiempo Restante:', `${hoursRemaining}h ${minutesRemaining}m`);

    const pricePerTicket = lottery.priceTicketInUsdt;
    const priceFormatted = formatUnits(pricePerTicket, 18);
    console.log('💵 Precio por Ticket:', priceFormatted, 'USDT');

    const discountDivisor = Number(lottery.discountDivisor);
    console.log('🎁 Divisor de Descuento:', discountDivisor);

    // === VERIFICAR BALANCE DE USDT ===
    console.log('\n═'.repeat(60));
    console.log('\n💰 Analizando balance de USDT...\n');

    const usdtBalance = await USDT.balanceOf(wallet.address);
    const usdtFormatted = formatUnits(usdtBalance, 18);
    console.log('💵 Balance USDT:', usdtFormatted, 'USDT');

    if (parseFloat(usdtFormatted) < parseFloat(priceFormatted)) {
        console.error('\n❌ ERROR: Balance de USDT insuficiente');
        console.error('   Necesitas al menos', priceFormatted, 'USDT para comprar 1 ticket');
        console.error('   Tu balance:', usdtFormatted, 'USDT');
        process.exit(1);
    }

    // === OBTENER LÍMITES DEL CONTRATO ===
    const maxTicketsPerTx = Number(await Lottery.maxNumberTicketsPerBuyOrClaim());
    console.log('📏 Máximo de tickets por transacción:', maxTicketsPerTx);

    // === CALCULAR CUÁNTOS TICKETS SE PUEDEN COMPRAR ===
    console.log('\n═'.repeat(60));
    console.log('\n📊 Calculando capacidad de compra...\n');

    const usdtBalanceNum = parseFloat(usdtFormatted);
    const pricePerTicketNum = parseFloat(priceFormatted);

    // Calcular el máximo de tickets que se pueden comprar con el balance disponible
    let maxAffordable = 0;
    for (let i = 1; i <= maxTicketsPerTx; i++) {
        // Calcular precio con descuento usando la fórmula del contrato
        // totalPrice = (pricePerTicket * ticketCount * (discountDivisor + 1 - ticketCount)) / discountDivisor
        const numerator = pricePerTicketNum * i * (discountDivisor + 1 - i);
        const totalPrice = numerator / discountDivisor;

        if (totalPrice <= usdtBalanceNum) {
            maxAffordable = i;
        } else {
            break;
        }
    }

    console.log('✅ Puedes comprar hasta:', maxAffordable, 'tickets con tu balance actual');

    if (maxAffordable === 0) {
        console.error('\n❌ ERROR: No tienes suficiente USDT para comprar tickets');
        process.exit(1);
    }

    // === DETERMINAR CANTIDAD A COMPRAR ===
    let ticketCount = maxAffordable;

    // Si se pasó un argumento en la línea de comandos
    if (process.argv[2]) {
        const requestedCount = parseInt(process.argv[2], 10);
        if (isNaN(requestedCount) || requestedCount <= 0) {
            console.error('\n❌ ERROR: Cantidad inválida:', process.argv[2]);
            console.error('   Usa: node scripts/buy-tickets.js [cantidad]');
            process.exit(1);
        }

        if (requestedCount > maxTicketsPerTx) {
            console.error(`\n❌ ERROR: La cantidad solicitada (${requestedCount}) excede el máximo permitido (${maxTicketsPerTx})`);
            process.exit(1);
        }

        if (requestedCount > maxAffordable) {
            console.error(`\n❌ ERROR: No tienes suficiente USDT para comprar ${requestedCount} tickets`);
            console.error(`   Puedes comprar hasta: ${maxAffordable} tickets`);
            process.exit(1);
        }

        ticketCount = requestedCount;
    }

    // === CALCULAR PRECIO TOTAL CON DESCUENTO ===
    console.log('\n═'.repeat(60));
    console.log(`\n💳 Calculando precio para ${ticketCount} tickets...\n`);

    const totalPriceWei = await Lottery.calculateTotalPriceForBulkTickets(
        discountDivisor,
        pricePerTicket,
        ticketCount
    );
    const totalPriceFormatted = formatUnits(totalPriceWei, 18);

    const priceWithoutDiscount = pricePerTicketNum * ticketCount;
    const discountAmount = priceWithoutDiscount - parseFloat(totalPriceFormatted);
    const discountPercent = ticketCount > 1 ? (discountAmount / priceWithoutDiscount) * 100 : 0;

    console.log('📦 Cantidad de Tickets:', ticketCount);
    console.log('💵 Precio sin descuento:', priceWithoutDiscount.toFixed(2), 'USDT');
    if (ticketCount > 1) {
        console.log('🎁 Descuento:', discountAmount.toFixed(2), 'USDT', `(${discountPercent.toFixed(2)}%)`);
    }
    console.log('✅ Precio Total a Pagar:', totalPriceFormatted, 'USDT');
    console.log('💰 Balance después de la compra:', (usdtBalanceNum - parseFloat(totalPriceFormatted)).toFixed(2), 'USDT');

    // === VERIFICAR APROBACIÓN DE USDT ===
    console.log('\n═'.repeat(60));
    console.log('\n🔐 Verificando aprobación de USDT...\n');

    const allowance = await USDT.allowance(wallet.address, lotteryAddress);
    const allowanceFormatted = formatUnits(allowance, 18);
    console.log('✓ Aprobación actual:', allowanceFormatted, 'USDT');

    const needsApproval = parseFloat(allowanceFormatted) < parseFloat(totalPriceFormatted);

    if (needsApproval) {
        console.log('⚠️  Se necesita aprobación de USDT');
        console.log('   Cantidad requerida:', totalPriceFormatted, 'USDT');
        console.log('   Se aprobará automáticamente antes de la compra');
    } else {
        console.log('✅ Ya tienes aprobación suficiente');
    }

    // === GENERAR NÚMEROS DE TICKETS ===
    const ticketNumbers = [];
    for (let i = 0; i < ticketCount; i++) {
        ticketNumbers.push(generateTicketNumber(i));
    }

    console.log('\n═'.repeat(60));
    console.log('\n🎲 Números de tickets generados (sistemáticos para garantizar tier 2):\n');

    // Mostrar primeros 5 y últimos 5 si hay muchos
    if (ticketCount <= 10) {
        ticketNumbers.forEach((num, idx) => {
            const digits = num.toString().substring(1);
            console.log(`   Ticket ${idx + 1}: ${digits}`);
        });
    } else {
        for (let i = 0; i < 5; i++) {
            const digits = ticketNumbers[i].toString().substring(1);
            console.log(`   Ticket ${i + 1}: ${digits}`);
        }
        console.log(`   ... (${ticketCount - 10} tickets más) ...`);
        for (let i = ticketCount - 5; i < ticketCount; i++) {
            const digits = ticketNumbers[i].toString().substring(1);
            console.log(`   Ticket ${i + 1}: ${digits}`);
        }
    }

    // === CONFIRMACIÓN ===
    console.log('\n═'.repeat(60));
    console.log('\n📋 RESUMEN DE LA COMPRA:\n');
    console.log('   Lotería ID:', currentLotteryId.toString());
    console.log('   Cantidad de tickets:', ticketCount);
    console.log('   Precio total:', totalPriceFormatted, 'USDT');
    if (ticketCount > 1) {
        console.log('   Descuento aplicado:', discountPercent.toFixed(2) + '%');
    }
    console.log('   Balance después:', (usdtBalanceNum - parseFloat(totalPriceFormatted)).toFixed(2), 'USDT');
    console.log('');

    const answer = await askQuestion('¿Deseas proceder con la compra? (si/no): ');

    if (answer.toLowerCase() !== 'si' && answer.toLowerCase() !== 's' && answer.toLowerCase() !== 'yes' && answer.toLowerCase() !== 'y') {
        console.log('\n❌ Compra cancelada por el usuario');
        process.exit(0);
    }

    // === REALIZAR LA COMPRA ===
    console.log('\n═'.repeat(60));
    console.log('\n🚀 Iniciando proceso de compra...\n');

    try {
        // Paso 1: Aprobar USDT si es necesario
        if (needsApproval) {
            console.log('📝 Paso 1/2: Aprobando USDT...');

            // Aprobar una cantidad grande para evitar múltiples aprobaciones
            const approvalAmount = parseUnits('1000000', 18); // 1M USDT
            const approveTx = await USDT.approve(lotteryAddress, approvalAmount);
            console.log('   ⛓️  Tx de aprobación:', approveTx.hash);
            console.log('   🔗 Ver en BSCScan:', `https://testnet.bscscan.com/tx/${approveTx.hash}`);
            console.log('   ⏳ Esperando confirmación...');

            const approveReceipt = await approveTx.wait();
            console.log('   ✅ Aprobación confirmada');
            console.log('   📦 Block:', approveReceipt.blockNumber);
            console.log('   ⛽ Gas usado:', approveReceipt.gasUsed.toString());
            console.log('');
        } else {
            console.log('✓ Paso 1/2: Aprobación no necesaria (ya aprobado)');
            console.log('');
        }

        // Paso 2: Comprar tickets
        console.log('📝 Paso 2/2: Comprando tickets...');
        const buyTx = await Lottery.buyTickets(currentLotteryId, ticketNumbers);
        console.log('   ⛓️  Tx de compra:', buyTx.hash);
        console.log('   🔗 Ver en BSCScan:', `https://testnet.bscscan.com/tx/${buyTx.hash}`);
        console.log('   ⏳ Esperando confirmación...');

        const buyReceipt = await buyTx.wait();
        console.log('   ✅ Compra confirmada');
        console.log('   📦 Block:', buyReceipt.blockNumber);
        console.log('   ⛽ Gas usado:', buyReceipt.gasUsed.toString());

        // === ÉXITO ===
        console.log('\n═'.repeat(60));
        console.log('\n🎉 ¡COMPRA EXITOSA!\n');
        console.log('✅ Has comprado', ticketCount, 'tickets');
        console.log('💰 Total pagado:', totalPriceFormatted, 'USDT');
        console.log('🎫 Tus tickets están listos para el sorteo');
        console.log('');
        console.log('📊 Puedes ver tus tickets en la aplicación web');
        console.log('');

    } catch (error) {
        console.error('\n═'.repeat(60));
        console.error('\n❌ ERROR en la compra:\n');

        // Analizar el error para dar mensajes útiles
        if (error.reason) {
            console.error('   Razón:', error.reason);
        } else if (error.message) {
            console.error('   Mensaje:', error.message);

            // Errores comunes
            if (error.message.includes('Lottery is not open')) {
                console.error('\n   💡 La lotería ya no está abierta');
                console.error('      Puede que haya cerrado mientras preparabas la compra');
            } else if (error.message.includes('Too many tickets')) {
                console.error('\n   💡 Estás intentando comprar demasiados tickets');
                console.error('      Máximo permitido:', maxTicketsPerTx);
            } else if (error.message.includes('insufficient funds')) {
                console.error('\n   💡 Fondos insuficientes (BNB o USDT)');
                console.error('      Verifica tu balance');
            } else if (error.message.includes('allowance')) {
                console.error('\n   💡 Problema con la aprobación de USDT');
                console.error('      Intenta ejecutar el script nuevamente');
            } else if (error.message.includes('user rejected')) {
                console.error('\n   💡 Transacción rechazada en la wallet');
            }
        }

        if (error.data) {
            console.error('\n   Datos del error:', error.data);
        }

        process.exit(1);
    }
}

main().catch((error) => {
    console.error('\n═'.repeat(60));
    console.error('\n💥 ERROR FATAL:\n');
    console.error(error);
    process.exit(1);
});
