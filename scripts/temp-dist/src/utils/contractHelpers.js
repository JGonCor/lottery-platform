"use strict";
/**
 * Contract Helpers
 * Utilities for interacting with smart contracts
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateRealDiscount = exports.calculateRealTotalPrice = exports.buyRandomTickets = exports.viewUserInfoForLotteryId = exports.viewLottery = exports.getCurrentLotteryId = exports.claimTickets = exports.buyTickets = exports.getUsdtBalance = exports.approveUsdtSpending = exports.checkUsdtAllowance = exports.getTokenContract = exports.getUsdtContractWithSigner = exports.getUsdtContract = exports.getLotteryContractWithSigner = exports.getLotteryContract = void 0;
const ethers_1 = require("ethers");
const environment_1 = require("../config/environment");
const ethers_2 = require("./ethers");
const logger_1 = __importDefault(require("./logger"));
// Import ABIs
const NexusLotteryABI_json_1 = __importDefault(require("../contracts/NexusLotteryABI.json"));
const TokenABI_json_1 = __importDefault(require("../contracts/TokenABI.json"));
// Extract ABI from Hardhat artifact format if needed
const NexusLotteryABI = NexusLotteryABI_json_1.default.abi || NexusLotteryABI_json_1.default;
const ensureCorrectNetwork = async () => {
    if (typeof window === 'undefined' || !window.ethereum) {
        throw new Error('No hay proveedor de Ethereum disponible. Abre MetaMask.');
    }
    const provider = await (0, ethers_2.getBrowserProvider)();
    if (!provider) {
        throw new Error('No se pudo acceder a la wallet del navegador.');
    }
    const network = await provider.getNetwork();
    const currentChainId = Number(network.chainId);
    if (currentChainId !== environment_1.config.chainId) {
        const target = environment_1.config.network === 'mainnet' ? 'BSC Mainnet (56)' : 'BSC Testnet (97)';
        throw new Error(`Red incorrecta. Cambia tu wallet a ${target}.`);
    }
};
/**
 * Get Nexus Lottery contract instance (read-only)
 */
const getLotteryContract = () => {
    // Verificar red antes de crear el contrato (solo si hay window.ethereum)
    if (typeof window !== 'undefined' && window.ethereum) {
        // Verificación asíncrona no bloqueante - se hace en las funciones que usan el contrato
        // Aquí solo creamos el contrato, la validación se hace en las funciones que lo llaman
    }
    // CAMBIO CRÍTICO: Usar JsonRpcProvider directo en lugar de getProvider()
    // para evitar problemas con FallbackProvider que puede cachear datos o mezclar redes
    const rpcUrl = (0, ethers_2.getRpcUrl)();
    const provider = new ethers_1.JsonRpcProvider(rpcUrl, {
        chainId: environment_1.config.chainId,
        name: environment_1.config.network === 'testnet' ? 'BSC Testnet' : 'BSC Mainnet'
    });
    const address = environment_1.config.contracts.lottery;
    if (!address || !(0, ethers_2.isValidAddress)(address)) {
        const msg = 'Lottery contract address is not configured or invalid. Set LOTTERY_CONTRACT_ADDRESS in .env';
        logger_1.default.error(msg, { address });
        throw new Error(msg);
    }
    logger_1.default.debug('Creating lottery contract instance', { address, abiLength: Array.isArray(NexusLotteryABI) ? NexusLotteryABI.length : 'invalid' });
    if (!Array.isArray(NexusLotteryABI)) {
        logger_1.default.error('NexusLotteryABI is not an array', { type: typeof NexusLotteryABI, value: NexusLotteryABI });
        throw new Error('Invalid ABI format for Lottery contract');
    }
    return new ethers_1.Contract(address, NexusLotteryABI, provider);
};
exports.getLotteryContract = getLotteryContract;
/**
 * Get Nexus Lottery contract instance with signer (for writing)
 */
const getLotteryContractWithSigner = async () => {
    const signer = await (0, ethers_2.getSigner)();
    if (!signer) {
        logger_1.default.error('No signer available for lottery contract');
        return null;
    }
    const address = environment_1.config.contracts.lottery;
    if (!address || !(0, ethers_2.isValidAddress)(address)) {
        const msg = 'Lottery contract address is not configured or invalid. Set LOTTERY_CONTRACT_ADDRESS in .env';
        logger_1.default.error(msg, { address });
        return null;
    }
    logger_1.default.debug('Creating lottery contract with signer', { address });
    if (!Array.isArray(NexusLotteryABI)) {
        logger_1.default.error('NexusLotteryABI is not an array', { type: typeof NexusLotteryABI });
        return null;
    }
    return new ethers_1.Contract(address, NexusLotteryABI, signer);
};
exports.getLotteryContractWithSigner = getLotteryContractWithSigner;
/**
 * Get USDT token contract instance (read-only)
 */
const getUsdtContract = () => {
    const provider = (0, ethers_2.getProvider)();
    const address = environment_1.config.contracts.usdt;
    if (!address || !(0, ethers_2.isValidAddress)(address)) {
        const msg = 'USDT contract address is not configured or invalid. Set USDT_CONTRACT_ADDRESS in .env';
        logger_1.default.error(msg, { address });
        throw new Error(msg);
    }
    logger_1.default.debug('Creating USDT contract instance', { address });
    if (!Array.isArray(TokenABI_json_1.default)) {
        logger_1.default.error('TokenABI is not an array', { type: typeof TokenABI_json_1.default });
        throw new Error('Invalid ABI format for USDT contract');
    }
    return new ethers_1.Contract(address, TokenABI_json_1.default, provider);
};
exports.getUsdtContract = getUsdtContract;
/**
 * Get USDT token contract instance with signer (for writing)
 */
const getUsdtContractWithSigner = async () => {
    const signer = await (0, ethers_2.getSigner)();
    if (!signer) {
        logger_1.default.error('No signer available for USDT contract');
        return null;
    }
    const address = environment_1.config.contracts.usdt;
    if (!address || !(0, ethers_2.isValidAddress)(address)) {
        const msg = 'USDT contract address is not configured or invalid. Set USDT_CONTRACT_ADDRESS in .env';
        logger_1.default.error(msg, { address });
        return null;
    }
    logger_1.default.debug('Creating USDT contract with signer', { address });
    if (!Array.isArray(TokenABI_json_1.default)) {
        logger_1.default.error('TokenABI is not an array', { type: typeof TokenABI_json_1.default });
        return null;
    }
    return new ethers_1.Contract(address, TokenABI_json_1.default, signer);
};
exports.getUsdtContractWithSigner = getUsdtContractWithSigner;
/**
 * Get generic ERC20 token contract
 */
const getTokenContract = (tokenAddress, signerOrProvider) => {
    const provider = signerOrProvider || (0, ethers_2.getProvider)();
    if (!Array.isArray(TokenABI_json_1.default)) {
        logger_1.default.error('TokenABI is not an array', { type: typeof TokenABI_json_1.default });
        throw new Error('Invalid ABI format for token contract');
    }
    return new ethers_1.Contract(tokenAddress, TokenABI_json_1.default, provider);
};
exports.getTokenContract = getTokenContract;
/**
 * Check USDT allowance for lottery contract
 */
const checkUsdtAllowance = async (ownerAddress) => {
    try {
        if (typeof window !== 'undefined' && window.ethereum) {
            try {
                const provider = await (0, ethers_2.getBrowserProvider)();
                if (provider) {
                    const network = await provider.getNetwork();
                    const currentChainId = Number(network.chainId);
                    if (currentChainId !== environment_1.config.chainId) {
                        logger_1.default.warn('Network mismatch detected while checking allowance. Continuing with RPC provider.', {
                            expectedChainId: environment_1.config.chainId,
                            currentChainId,
                            network: environment_1.config.network
                        });
                    }
                }
            }
            catch (networkCheckError) {
                // Si no podemos verificar la red, continuar de todas formas
                logger_1.default.debug('Could not verify network, proceeding anyway', networkCheckError);
            }
        }
        const rpcUrl = (0, ethers_2.getRpcUrl)();
        const directProvider = new ethers_1.JsonRpcProvider(rpcUrl, {
            chainId: environment_1.config.chainId,
            name: environment_1.config.network === 'testnet' ? 'BSC Testnet' : 'BSC Mainnet'
        });
        if (!Array.isArray(TokenABI_json_1.default)) {
            logger_1.default.error('TokenABI is not an array', { type: typeof TokenABI_json_1.default });
            throw new Error('Invalid ABI format for USDT contract');
        }
        const usdtContract = new ethers_1.Contract(environment_1.config.contracts.usdt, TokenABI_json_1.default, directProvider);
        const lotteryAddress = environment_1.config.contracts.lottery;
        const allowance = await usdtContract.allowance(ownerAddress, lotteryAddress);
        const allowanceFormatted = ethers_2.ethers.formatUnits(allowance, 18);
        logger_1.default.debug('USDT allowance checked', {
            owner: ownerAddress,
            spender: lotteryAddress,
            allowance: allowanceFormatted,
        });
        return allowanceFormatted;
    }
    catch (error) {
        // Si el error es de cambio de red, no loguear como error crítico
        if (error?.code === 'NETWORK_ERROR' || error?.shortMessage?.includes('network changed')) {
            logger_1.default.warn('Network changed during allowance check - skipping', {
                expectedChainId: environment_1.config.chainId,
                error: error.shortMessage || error.message
            });
            return '0';
        }
        logger_1.default.error('Failed to check USDT allowance', error);
        return '0';
    }
};
exports.checkUsdtAllowance = checkUsdtAllowance;
/**
 * Approve USDT spending for lottery contract
 */
const approveUsdtSpending = async (amount) => {
    try {
        await ensureCorrectNetwork();
        const usdtContract = await (0, exports.getUsdtContractWithSigner)();
        if (!usdtContract) {
            throw new Error('No signer available. Please try again.');
        }
        if (!amount || Number(amount) <= 0) {
            throw new Error('Invalid approval amount');
        }
        const lotteryAddress = environment_1.config.contracts.lottery;
        const amountWei = ethers_2.ethers.parseUnits(amount, 18);
        logger_1.default.info('Approving USDT spending', {
            spender: lotteryAddress,
            amount,
        });
        const tx = await usdtContract.approve(lotteryAddress, amountWei);
        logger_1.default.info('USDT approval transaction sent', { txHash: tx.hash });
        const receipt = await tx.wait();
        logger_1.default.info('USDT approval confirmed', {
            txHash: receipt.hash,
            blockNumber: receipt.blockNumber,
        });
        return receipt.hash;
    }
    catch (error) {
        logger_1.default.error('Failed to approve USDT spending', error);
        throw error;
    }
};
exports.approveUsdtSpending = approveUsdtSpending;
/**
 * Get USDT balance of address
 */
const getUsdtBalance = async (address) => {
    try {
        if (typeof window !== 'undefined' && window.ethereum) {
            try {
                const provider = await (0, ethers_2.getBrowserProvider)();
                if (provider) {
                    const network = await provider.getNetwork();
                    const currentChainId = Number(network.chainId);
                    if ((0, environment_1.isDevelopment)() || (0, environment_1.isTestnet)()) {
                        logger_1.default.debug('getUsdtBalance - Verificación de red:', {
                            currentChainId,
                            expectedChainId: environment_1.config.chainId,
                            coincide: currentChainId === environment_1.config.chainId
                        });
                    }
                    if (currentChainId !== environment_1.config.chainId) {
                        logger_1.default.warn('Network mismatch detected while reading USDT balance. Continuing with RPC provider.', {
                            expectedChainId: environment_1.config.chainId,
                            currentChainId,
                            network: environment_1.config.network
                        });
                    }
                }
                else {
                    if ((0, environment_1.isDevelopment)() || (0, environment_1.isTestnet)()) {
                        logger_1.default.debug('No hay browser provider, continuando con provider RPC');
                    }
                }
            }
            catch (networkCheckError) {
                // Si no podemos verificar la red, continuar de todas formas
                logger_1.default.debug('Could not verify network, proceeding anyway', networkCheckError);
            }
        }
        const usdtAddress = environment_1.config.contracts.usdt;
        // Usar un provider RPC directo para evitar problemas con FallbackProvider
        // que puede mezclar redes (testnet/mainnet)
        const rpcUrl = (0, ethers_2.getRpcUrl)();
        const directProvider = new ethers_1.JsonRpcProvider(rpcUrl, {
            chainId: environment_1.config.chainId,
            name: environment_1.config.network === 'testnet' ? 'BSC Testnet' : 'BSC Mainnet'
        });
        // Crear contrato USDT con el provider directo
        if (!Array.isArray(TokenABI_json_1.default)) {
            logger_1.default.error('TokenABI is not an array', { type: typeof TokenABI_json_1.default });
            throw new Error('Invalid ABI format for USDT contract');
        }
        const usdtContract = new ethers_1.Contract(usdtAddress, TokenABI_json_1.default, directProvider);
        try {
            const balance = await usdtContract.balanceOf(address);
            const balanceFormatted = ethers_2.ethers.formatUnits(balance, 18);
            logger_1.default.debug('USDT balance fetched', {
                address,
                usdtContractAddress: usdtAddress,
                balance: balanceFormatted,
                rawBalance: balance.toString(),
            });
            return balanceFormatted;
        }
        catch (balanceError) {
            console.error('❌ Error al consultar balance:', balanceError);
            console.error('❌ Detalles del error:', {
                message: balanceError.message,
                code: balanceError.code,
                data: balanceError.data,
                tokenAddress: usdtAddress,
                userAddress: address
            });
            throw balanceError;
        }
    }
    catch (error) {
        // Si el error es de cambio de red, no loguear como error crítico
        if (error?.code === 'NETWORK_ERROR' || error?.shortMessage?.includes('network changed')) {
            logger_1.default.warn('Network changed during USDT balance check - skipping', {
                expectedChainId: environment_1.config.chainId,
                error: error.shortMessage || error.message
            });
            return '0';
        }
        logger_1.default.error('Failed to get USDT balance', error);
        return '0';
    }
};
exports.getUsdtBalance = getUsdtBalance;
/**
 * Buy lottery tickets
 */
// Legacy buy: converts numbers "1xxxxxx" already preparado en llamada superior
const buyTickets = async (ticketNumbers) => {
    try {
        await ensureCorrectNetwork();
        const lottery = await (0, exports.getLotteryContractWithSigner)();
        if (!lottery)
            throw new Error('No signer available. Please try again.');
        const currentLotteryId = await lottery.currentLotteryId();
        logger_1.default.info('Buying tickets', { lotteryId: currentLotteryId.toString(), ticketCount: ticketNumbers.length });
        // Obtener el precio total necesario para estos tickets
        const lotteryData = await lottery.viewLottery(currentLotteryId);
        const pricePerTicket = lotteryData.priceTicketInUsdt;
        const discountDivisor = lotteryData.discountDivisor;
        // Calcular precio total con descuento
        const ticketCount = BigInt(ticketNumbers.length);
        let totalPrice;
        if (ticketCount === BigInt(1)) {
            totalPrice = pricePerTicket;
        }
        else {
            // Calcular con descuento: totalPrice = (pricePerTicket * ticketCount) - (pricePerTicket * ticketCount * (ticketCount - 1) / discountDivisor)
            const basePrice = pricePerTicket * ticketCount;
            const discountAmount = (pricePerTicket * ticketCount * (ticketCount - 1n)) / discountDivisor;
            totalPrice = basePrice - discountAmount;
        }
        // Verificar y solicitar aprobación si es necesario
        const signer = await (0, ethers_2.getSigner)();
        if (!signer)
            throw new Error('No signer available');
        const userAddress = await signer.getAddress();
        const allowance = await (0, exports.checkUsdtAllowance)(userAddress);
        const allowanceWei = ethers_2.ethers.parseUnits(allowance, 18);
        if ((0, environment_1.isDevelopment)() || (0, environment_1.isTestnet)()) {
            logger_1.default.debug('buyTickets - Verificando allowance:', {
                allowance: allowance,
                allowanceWei: allowanceWei.toString(),
                required: totalPrice.toString(),
                tieneSuficiente: allowanceWei >= totalPrice
            });
        }
        // Si el allowance no es suficiente, solicitar aprobación automáticamente
        if (allowanceWei < totalPrice) {
            logger_1.default.info('Insufficient allowance, requesting approval', {
                currentAllowance: allowance,
                required: ethers_2.ethers.formatUnits(totalPrice, 18)
            });
            const approvalAmount = ethers_2.ethers.formatUnits(totalPrice, 18);
            await (0, exports.approveUsdtSpending)(approvalAmount);
            // Esperar un momento para que la transacción se confirme
            await new Promise(resolve => setTimeout(resolve, 2000));
            // Verificar nuevamente el allowance
            const newAllowance = await (0, exports.checkUsdtAllowance)(userAddress);
            const newAllowanceWei = ethers_2.ethers.parseUnits(newAllowance, 18);
            if (newAllowanceWei < totalPrice) {
                throw new Error('Approval transaction completed but allowance is still insufficient. Please try again.');
            }
            logger_1.default.info('Approval successful, proceeding with purchase');
        }
        const tx = await lottery.buyTickets(currentLotteryId, ticketNumbers);
        const receipt = await tx.wait();
        return receipt.hash;
    }
    catch (error) {
        // Si el error es específicamente de allowance, proporcionar un mensaje más claro
        if (error?.reason?.includes('allowance') || error?.message?.includes('allowance')) {
            logger_1.default.error('Failed to buy tickets - allowance issue', error);
            throw new Error('Insufficient USDT allowance. Please approve USDT spending first.');
        }
        logger_1.default.error('Failed to buy tickets', error);
        throw error;
    }
};
exports.buyTickets = buyTickets;
/**
 * Claim prize for tickets
 */
const claimTickets = async (lotteryId, ticketIds, brackets) => {
    try {
        await ensureCorrectNetwork();
        const lottery = await (0, exports.getLotteryContractWithSigner)();
        if (!lottery)
            throw new Error('No signer available. Please try again.');
        logger_1.default.info('Claiming tickets', { lotteryId, ticketIds, brackets });
        const tx = await lottery.claimTickets(lotteryId, ticketIds, brackets);
        const receipt = await tx.wait();
        return receipt.hash;
    }
    catch (error) {
        logger_1.default.error('Failed to claim tickets', error);
        throw error;
    }
};
exports.claimTickets = claimTickets;
/**
 * Get current lottery ID
 */
const getCurrentLotteryId = async () => {
    try {
        // Verificar que la red sea correcta antes de intentar la llamada
        if (typeof window !== 'undefined' && window.ethereum) {
            try {
                const provider = await (0, ethers_2.getBrowserProvider)();
                if (provider) {
                    const network = await provider.getNetwork();
                    const currentChainId = Number(network.chainId);
                    if (currentChainId !== environment_1.config.chainId) {
                        logger_1.default.warn('Network mismatch detected while checking lottery ID. Falling back to RPC provider.', {
                            expectedChainId: environment_1.config.chainId,
                            currentChainId,
                            network: environment_1.config.network
                        });
                    }
                }
            }
            catch (networkCheckError) {
                logger_1.default.debug('Could not verify network, proceeding anyway', networkCheckError);
            }
        }
        const lottery = (0, exports.getLotteryContract)();
        const id = await lottery.currentLotteryId();
        return Number(id);
    }
    catch (error) {
        // Si el error es de cambio de red, no loguear como error crítico
        if (error?.code === 'NETWORK_ERROR' ||
            error?.shortMessage?.includes('network changed') ||
            error?.message?.includes('network changed')) {
            logger_1.default.warn('Network changed during lottery ID check - skipping', {
                expectedChainId: environment_1.config.chainId,
                error: error.shortMessage || error.message
            });
            return 0;
        }
        // Solo loguear como error si no es un error de cambio de red
        console.error('❌ [getCurrentLotteryId] ERROR:', {
            error: error.message || error,
            errorType: error.name,
            contractAddress: environment_1.config.contracts.lottery,
            chainId: environment_1.config.chainId,
            network: environment_1.config.network
        });
        logger_1.default.error('Failed to get current lottery id', {
            error: error.message || error,
            errorType: error.name
        });
        return 0;
    }
};
exports.getCurrentLotteryId = getCurrentLotteryId;
/**
 * View lottery information
 */
const viewLottery = async (lotteryId) => {
    try {
        // Verificar que la red sea correcta antes de intentar la llamada
        if (typeof window !== 'undefined' && window.ethereum) {
            try {
                const provider = await (0, ethers_2.getBrowserProvider)();
                if (provider) {
                    const network = await provider.getNetwork();
                    const currentChainId = Number(network.chainId);
                    if (currentChainId !== environment_1.config.chainId) {
                        logger_1.default.warn('Network mismatch detected while reading lottery data. Continuing with RPC provider.', {
                            expectedChainId: environment_1.config.chainId,
                            currentChainId,
                            network: environment_1.config.network
                        });
                    }
                }
            }
            catch (networkCheckError) {
                logger_1.default.debug('Could not verify network, proceeding anyway', networkCheckError);
            }
        }
        const lottery = (0, exports.getLotteryContract)();
        return await lottery.viewLottery(lotteryId);
    }
    catch (error) {
        // Si el error es de cambio de red, no loguear como error crítico
        if (error?.code === 'NETWORK_ERROR' || error?.shortMessage?.includes('network changed')) {
            logger_1.default.warn('Network changed during lottery view - skipping', {
                error: error.shortMessage || error.message
            });
            return null;
        }
        logger_1.default.error('Failed to view lottery', error);
        return null;
    }
};
exports.viewLottery = viewLottery;
/**
 * View user tickets for lottery
 */
const viewUserInfoForLotteryId = async (userAddress, lotteryId, cursor = 0, size = 100) => {
    try {
        // Verificar que la red sea correcta antes de intentar la llamada
        if (typeof window !== 'undefined' && window.ethereum) {
            try {
                const provider = await (0, ethers_2.getBrowserProvider)();
                if (provider) {
                    const network = await provider.getNetwork();
                    const currentChainId = Number(network.chainId);
                    if (currentChainId !== environment_1.config.chainId) {
                        logger_1.default.warn('Network mismatch detected while reading user tickets. Continuing with RPC provider.', {
                            expectedChainId: environment_1.config.chainId,
                            currentChainId,
                            network: environment_1.config.network
                        });
                    }
                }
            }
            catch (networkCheckError) {
                logger_1.default.debug('Could not verify network, proceeding anyway', networkCheckError);
            }
        }
        const lottery = (0, exports.getLotteryContract)();
        const res = await lottery.viewUserInfoForLotteryId(userAddress, lotteryId, cursor, size);
        return {
            ticketIds: res[0],
            ticketNumbers: res[1].map((n) => Number(n)),
            ticketStatuses: res[2],
            nextCursor: res[3],
        };
    }
    catch (error) {
        // Si el error es de cambio de red, no loguear como error crítico
        if (error?.code === 'NETWORK_ERROR' || error?.shortMessage?.includes('network changed')) {
            logger_1.default.warn('Network changed during user tickets view - skipping', {
                error: error.shortMessage || error.message
            });
            return null;
        }
        logger_1.default.error('Failed to view user tickets', error);
        return null;
    }
};
exports.viewUserInfoForLotteryId = viewUserInfoForLotteryId;
/**
 * Calculate total price for bulk tickets
 */
// Not supported on legacy contract
const buyRandomTickets = async (_count) => {
    throw new Error('Random purchase not supported on current contract');
};
exports.buyRandomTickets = buyRandomTickets;
/**
 * Calculate real total price for bulk tickets from contract
 * This queries the contract's calculateTotalPriceForBulkTickets function
 * to get the EXACT price with discount applied
 *
 * @param ticketCount - Number of tickets to purchase
 * @returns Total price in USDT (formatted string)
 *
 * @example
 * const price = await calculateRealTotalPrice(10);
 * // Returns "48.33" for 10 tickets with default divisor of 300
 */
const calculateRealTotalPrice = async (ticketCount) => {
    try {
        if (ticketCount <= 0) {
            logger_1.default.warn('Invalid ticket count for price calculation', { ticketCount });
            return '0';
        }
        // Verificar que la red sea correcta antes de intentar la llamada
        if (typeof window !== 'undefined' && window.ethereum) {
            try {
                const provider = await (0, ethers_2.getBrowserProvider)();
                if (provider) {
                    const network = await provider.getNetwork();
                    const currentChainId = Number(network.chainId);
                    if (currentChainId !== environment_1.config.chainId) {
                        logger_1.default.warn('Network mismatch detected while calculating price. Continuing with RPC provider.');
                    }
                }
            }
            catch (networkCheckError) {
                logger_1.default.debug('Could not verify network for price calculation', networkCheckError);
            }
        }
        const lottery = (0, exports.getLotteryContract)();
        const currentId = await lottery.currentLotteryId();
        if (currentId === 0) {
            logger_1.default.warn('No active lottery for price calculation');
            return '0';
        }
        const lotteryData = await lottery.viewLottery(currentId);
        const pricePerTicket = lotteryData.priceTicketInUsdt;
        const discountDivisor = lotteryData.discountDivisor;
        logger_1.default.debug('Calculating price from contract', {
            ticketCount,
            pricePerTicket: ethers_2.ethers.formatUnits(pricePerTicket, 18),
            discountDivisor: discountDivisor.toString(),
        });
        // Call the contract's public calculateTotalPriceForBulkTickets function
        const totalPriceWei = await lottery.calculateTotalPriceForBulkTickets(discountDivisor, pricePerTicket, ticketCount);
        const totalPriceFormatted = ethers_2.ethers.formatUnits(totalPriceWei, 18);
        logger_1.default.debug('Price calculated from contract', {
            ticketCount,
            totalPrice: totalPriceFormatted,
        });
        return totalPriceFormatted;
    }
    catch (error) {
        if (error?.code === 'NETWORK_ERROR' || error?.shortMessage?.includes('network changed')) {
            logger_1.default.warn('Network changed during price calculation');
            return '0';
        }
        logger_1.default.error('Failed to calculate real total price', error);
        return '0';
    }
};
exports.calculateRealTotalPrice = calculateRealTotalPrice;
/**
 * Calculate real discount percentage for bulk tickets
 * This calculates the actual discount percentage by comparing
 * the discounted price vs non-discounted price
 *
 * @param ticketCount - Number of tickets to purchase
 * @param ticketPrice - Price per ticket in USDT (string)
 * @returns Discount percentage (e.g., 3.33 for 3.33% discount)
 *
 * @example
 * const discount = await calculateRealDiscount(10, "5.00");
 * // Returns 3.33 for 10 tickets
 */
const calculateRealDiscount = async (ticketCount, ticketPrice) => {
    try {
        if (ticketCount <= 1) {
            return 0; // No discount for 1 ticket
        }
        const totalReal = parseFloat(await (0, exports.calculateRealTotalPrice)(ticketCount));
        if (totalReal === 0) {
            logger_1.default.warn('Could not calculate discount - total price is 0');
            return 0;
        }
        const totalWithoutDiscount = ticketCount * parseFloat(ticketPrice);
        const discountAmount = totalWithoutDiscount - totalReal;
        const discountPercentage = (discountAmount / totalWithoutDiscount) * 100;
        logger_1.default.debug('Discount calculated', {
            ticketCount,
            totalWithoutDiscount,
            totalReal,
            discountAmount,
            discountPercentage,
        });
        return Math.max(0, discountPercentage); // Ensure non-negative
    }
    catch (error) {
        logger_1.default.error('Failed to calculate real discount', error);
        return 0;
    }
};
exports.calculateRealDiscount = calculateRealDiscount;
// Export all contract helpers
exports.default = {
    getLotteryContract: exports.getLotteryContract,
    getLotteryContractWithSigner: exports.getLotteryContractWithSigner,
    getUsdtContract: exports.getUsdtContract,
    getUsdtContractWithSigner: exports.getUsdtContractWithSigner,
    getTokenContract: exports.getTokenContract,
    checkUsdtAllowance: exports.checkUsdtAllowance,
    approveUsdtSpending: exports.approveUsdtSpending,
    getUsdtBalance: exports.getUsdtBalance,
    buyTickets: exports.buyTickets,
    buyRandomTickets: exports.buyRandomTickets,
    claimTickets: exports.claimTickets,
    getCurrentLotteryId: exports.getCurrentLotteryId,
    viewLottery: exports.viewLottery,
    viewUserInfoForLotteryId: exports.viewUserInfoForLotteryId,
    calculateRealTotalPrice: exports.calculateRealTotalPrice,
    calculateRealDiscount: exports.calculateRealDiscount,
};
