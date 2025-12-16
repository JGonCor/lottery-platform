/**
 * Contract Helpers
 * Utilities for interacting with smart contracts
 */

import { Contract, Signer, JsonRpcProvider } from 'ethers';
import { config, isDevelopment, isTestnet } from '../config/environment';
import { getProvider, getSigner, getBrowserProvider, ethers, isValidAddress, getRpcUrl } from './ethers';
import logger from './logger';

// Import ABIs
import NexusLotteryABI_RAW from '../contracts/NexusLotteryABI.json';
import TokenABI from '../contracts/TokenABI.json';

// Extract ABI from Hardhat artifact format if needed
const NexusLotteryABI = (NexusLotteryABI_RAW as any).abi || NexusLotteryABI_RAW;

const ensureCorrectNetwork = async (): Promise<void> => {
  if (typeof window === 'undefined' || !window.ethereum) {
    throw new Error('No hay proveedor de Ethereum disponible. Abre MetaMask.');
  }

  const provider = await getBrowserProvider();
  if (!provider) {
    throw new Error('No se pudo acceder a la wallet del navegador.');
  }

  const network = await provider.getNetwork();
  const currentChainId = Number(network.chainId);

  if (currentChainId !== config.chainId) {
    const target = config.network === 'mainnet' ? 'BSC Mainnet (56)' : 'BSC Testnet (97)';
    throw new Error(`Red incorrecta. Cambia tu wallet a ${target}.`);
  }
};

/**
 * Get Nexus Lottery contract instance (read-only)
 */
export const getLotteryContract = (): Contract => {
  // Verificar red antes de crear el contrato (solo si hay window.ethereum)
  if (typeof window !== 'undefined' && window.ethereum) {
    // Verificación asíncrona no bloqueante - se hace en las funciones que usan el contrato
    // Aquí solo creamos el contrato, la validación se hace en las funciones que lo llaman
  }

  // CAMBIO CRÍTICO: Usar JsonRpcProvider directo en lugar de getProvider()
  // para evitar problemas con FallbackProvider que puede cachear datos o mezclar redes
  const rpcUrl = getRpcUrl();
  const provider = new JsonRpcProvider(rpcUrl, {
    chainId: config.chainId,
    name: config.network === 'testnet' ? 'BSC Testnet' : 'BSC Mainnet'
  });

  const address = config.contracts.lottery;

  if (!address || !isValidAddress(address)) {
    const msg = 'Lottery contract address is not configured or invalid. Set LOTTERY_CONTRACT_ADDRESS in .env';
    logger.error(msg, { address });
    throw new Error(msg);
  }
  logger.debug('Creating lottery contract instance', { address, abiLength: Array.isArray(NexusLotteryABI) ? NexusLotteryABI.length : 'invalid' });
  if (!Array.isArray(NexusLotteryABI)) {
    logger.error('NexusLotteryABI is not an array', { type: typeof NexusLotteryABI, value: NexusLotteryABI });
    throw new Error('Invalid ABI format for Lottery contract');
  }
  return new Contract(address, NexusLotteryABI, provider);
};

/**
 * Get Nexus Lottery contract instance with signer (for writing)
 */
export const getLotteryContractWithSigner = async (): Promise<Contract | null> => {
  const signer = await getSigner();
  if (!signer) {
    logger.error('No signer available for lottery contract');
    return null;
  }
  const address = config.contracts.lottery;
  if (!address || !isValidAddress(address)) {
    const msg = 'Lottery contract address is not configured or invalid. Set LOTTERY_CONTRACT_ADDRESS in .env';
    logger.error(msg, { address });
    return null;
  }
  logger.debug('Creating lottery contract with signer', { address });
  if (!Array.isArray(NexusLotteryABI)) {
    logger.error('NexusLotteryABI is not an array', { type: typeof NexusLotteryABI });
    return null;
  }
  return new Contract(address, NexusLotteryABI, signer);
};

/**
 * Get USDT token contract instance (read-only)
 */
export const getUsdtContract = (): Contract => {
  const provider = getProvider();
  const address = config.contracts.usdt;


  if (!address || !isValidAddress(address)) {
    const msg = 'USDT contract address is not configured or invalid. Set USDT_CONTRACT_ADDRESS in .env';
    logger.error(msg, { address });
    throw new Error(msg);
  }

  logger.debug('Creating USDT contract instance', { address });
  if (!Array.isArray(TokenABI)) {
    logger.error('TokenABI is not an array', { type: typeof TokenABI });
    throw new Error('Invalid ABI format for USDT contract');
  }
  return new Contract(address, TokenABI, provider);
};

/**
 * Get USDT token contract instance with signer (for writing)
 */
export const getUsdtContractWithSigner = async (): Promise<Contract | null> => {
  const signer = await getSigner();
  if (!signer) {
    logger.error('No signer available for USDT contract');
    return null;
  }

  const address = config.contracts.usdt;
  if (!address || !isValidAddress(address)) {
    const msg = 'USDT contract address is not configured or invalid. Set USDT_CONTRACT_ADDRESS in .env';
    logger.error(msg, { address });
    return null;
  }
  logger.debug('Creating USDT contract with signer', { address });
  if (!Array.isArray(TokenABI)) {
    logger.error('TokenABI is not an array', { type: typeof TokenABI });
    return null;
  }
  return new Contract(address, TokenABI, signer);
};

/**
 * Get generic ERC20 token contract
 */
export const getTokenContract = (tokenAddress: string, signerOrProvider?: Signer): Contract => {
  const provider = signerOrProvider || getProvider();
  if (!Array.isArray(TokenABI)) {
    logger.error('TokenABI is not an array', { type: typeof TokenABI });
    throw new Error('Invalid ABI format for token contract');
  }
  return new Contract(tokenAddress, TokenABI, provider);
};

/**
 * Check USDT allowance for lottery contract
 */
export const checkUsdtAllowance = async (ownerAddress: string): Promise<string> => {
  try {
    if (typeof window !== 'undefined' && window.ethereum) {
      try {
        const provider = await getBrowserProvider();
        if (provider) {
          const network = await provider.getNetwork();
          const currentChainId = Number(network.chainId);

          if (currentChainId !== config.chainId) {
            logger.warn('Network mismatch detected while checking allowance. Continuing with RPC provider.', {
              expectedChainId: config.chainId,
              currentChainId,
              network: config.network
            });
          }
        }
      } catch (networkCheckError) {
        // Si no podemos verificar la red, continuar de todas formas
        logger.debug('Could not verify network, proceeding anyway', networkCheckError);
      }
    }

    const rpcUrl = getRpcUrl();
    const directProvider = new JsonRpcProvider(rpcUrl, {
      chainId: config.chainId,
      name: config.network === 'testnet' ? 'BSC Testnet' : 'BSC Mainnet'
    });

    if (!Array.isArray(TokenABI)) {
      logger.error('TokenABI is not an array', { type: typeof TokenABI });
      throw new Error('Invalid ABI format for USDT contract');
    }
    const usdtContract = new Contract(config.contracts.usdt, TokenABI, directProvider);
    const lotteryAddress = config.contracts.lottery;

    const allowance = await usdtContract.allowance(ownerAddress, lotteryAddress);
    const allowanceFormatted = ethers.formatUnits(allowance, 18);

    logger.debug('USDT allowance checked', {
      owner: ownerAddress,
      spender: lotteryAddress,
      allowance: allowanceFormatted,
    });

    return allowanceFormatted;
  } catch (error: any) {
    // Si el error es de cambio de red, no loguear como error crítico
    if (error?.code === 'NETWORK_ERROR' || error?.shortMessage?.includes('network changed')) {
      logger.warn('Network changed during allowance check - skipping', {
        expectedChainId: config.chainId,
        error: error.shortMessage || error.message
      });
      return '0';
    }

    logger.error('Failed to check USDT allowance', error);
    return '0';
  }
};

/**
 * Approve USDT spending for lottery contract
 */
export const approveUsdtSpending = async (amount: string): Promise<string> => {
  try {
    await ensureCorrectNetwork();

    const usdtContract = await getUsdtContractWithSigner();
    if (!usdtContract) {
      throw new Error('No signer available. Please try again.');
    }

    if (!amount || Number(amount) <= 0) {
      throw new Error('Invalid approval amount');
    }

    const lotteryAddress = config.contracts.lottery;
    const amountWei = ethers.parseUnits(amount, 18);

    logger.info('Approving USDT spending', {
      spender: lotteryAddress,
      amount,
    });

    const tx = await usdtContract.approve(lotteryAddress, amountWei);
    logger.info('USDT approval transaction sent', { txHash: tx.hash });

    const receipt = await tx.wait();
    logger.info('USDT approval confirmed', {
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
    });

    return receipt.hash;
  } catch (error) {
    logger.error('Failed to approve USDT spending', error);
    throw error;
  }
};

/**
 * Get USDT balance of address
 */
export const getUsdtBalance = async (address: string): Promise<string> => {
  try {
    if (typeof window !== 'undefined' && window.ethereum) {
      try {
        const provider = await getBrowserProvider();
        if (provider) {
          const network = await provider.getNetwork();
          const currentChainId = Number(network.chainId);

          if (isDevelopment() || isTestnet()) {
            logger.debug('getUsdtBalance - Verificación de red:', {
              currentChainId,
              expectedChainId: config.chainId,
              coincide: currentChainId === config.chainId
            });
          }

          if (currentChainId !== config.chainId) {
            logger.warn('Network mismatch detected while reading USDT balance. Continuing with RPC provider.', {
              expectedChainId: config.chainId,
              currentChainId,
              network: config.network
            });
          }
        } else {
          if (isDevelopment() || isTestnet()) {
            logger.debug('No hay browser provider, continuando con provider RPC');
          }
        }
      } catch (networkCheckError: any) {
        // Si no podemos verificar la red, continuar de todas formas
        logger.debug('Could not verify network, proceeding anyway', networkCheckError);
      }
    }

    const usdtAddress = config.contracts.usdt;

    // Usar un provider RPC directo para evitar problemas con FallbackProvider
    // que puede mezclar redes (testnet/mainnet)
    const rpcUrl = getRpcUrl();
    const directProvider = new JsonRpcProvider(rpcUrl, {
      chainId: config.chainId,
      name: config.network === 'testnet' ? 'BSC Testnet' : 'BSC Mainnet'
    });

    // Crear contrato USDT con el provider directo
    if (!Array.isArray(TokenABI)) {
      logger.error('TokenABI is not an array', { type: typeof TokenABI });
      throw new Error('Invalid ABI format for USDT contract');
    }
    const usdtContract = new Contract(usdtAddress, TokenABI, directProvider);

    try {

      const balance = await usdtContract.balanceOf(address);
      const balanceFormatted = ethers.formatUnits(balance, 18);

      logger.debug('USDT balance fetched', {
        address,
        usdtContractAddress: usdtAddress,
        balance: balanceFormatted,
        rawBalance: balance.toString(),
      });

      return balanceFormatted;
    } catch (balanceError: any) {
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
  } catch (error: any) {
    // Si el error es de cambio de red, no loguear como error crítico
    if (error?.code === 'NETWORK_ERROR' || error?.shortMessage?.includes('network changed')) {
      logger.warn('Network changed during USDT balance check - skipping', {
        expectedChainId: config.chainId,
        error: error.shortMessage || error.message
      });
      return '0';
    }

    logger.error('Failed to get USDT balance', error);
    return '0';
  }
};

/**
 * Buy lottery tickets
 */
// Legacy buy: converts numbers "1xxxxxx" already preparado en llamada superior
export const buyTickets = async (ticketNumbers: number[]): Promise<string> => {
  try {
    await ensureCorrectNetwork();

    const lottery = await getLotteryContractWithSigner();
    if (!lottery) throw new Error('No signer available. Please try again.');

    const currentLotteryId = await lottery.currentLotteryId();
    logger.info('Buying tickets', { lotteryId: currentLotteryId.toString(), ticketCount: ticketNumbers.length });

    // Obtener el precio total necesario para estos tickets
    const lotteryData = await lottery.viewLottery(currentLotteryId);
    const pricePerTicket = lotteryData.priceTicketInUsdt;
    const discountDivisor = lotteryData.discountDivisor;

    // Calcular precio total con descuento
    const ticketCount = BigInt(ticketNumbers.length);
    let totalPrice: bigint;

    if (ticketCount === BigInt(1)) {
      totalPrice = pricePerTicket;
    } else {
      // Calcular con descuento: totalPrice = (pricePerTicket * ticketCount) - (pricePerTicket * ticketCount * (ticketCount - 1) / discountDivisor)
      const basePrice = pricePerTicket * ticketCount;
      const discountAmount = (pricePerTicket * ticketCount * (ticketCount - 1n)) / discountDivisor;
      totalPrice = basePrice - discountAmount;
    }

    // Verificar y solicitar aprobación si es necesario
    const signer = await getSigner();
    if (!signer) throw new Error('No signer available');

    const userAddress = await signer.getAddress();
    const allowance = await checkUsdtAllowance(userAddress);
    const allowanceWei = ethers.parseUnits(allowance, 18);

    if (isDevelopment() || isTestnet()) {
      logger.debug('buyTickets - Verificando allowance:', {
        allowance: allowance,
        allowanceWei: allowanceWei.toString(),
        required: totalPrice.toString(),
        tieneSuficiente: allowanceWei >= totalPrice
      });
    }

    // Si el allowance no es suficiente, solicitar aprobación automáticamente
    if (allowanceWei < totalPrice) {
      logger.info('Insufficient allowance, requesting approval', {
        currentAllowance: allowance,
        required: ethers.formatUnits(totalPrice, 18)
      });

      const approvalAmount = ethers.formatUnits(totalPrice, 18);
      await approveUsdtSpending(approvalAmount);

      // Esperar un momento para que la transacción se confirme
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Verificar nuevamente el allowance
      const newAllowance = await checkUsdtAllowance(userAddress);
      const newAllowanceWei = ethers.parseUnits(newAllowance, 18);

      if (newAllowanceWei < totalPrice) {
        throw new Error('Approval transaction completed but allowance is still insufficient. Please try again.');
      }

      logger.info('Approval successful, proceeding with purchase');
    }

    const tx = await lottery.buyTickets(currentLotteryId, ticketNumbers);
    const receipt = await tx.wait();
    return receipt.hash;
  } catch (error: any) {
    // Si el error es específicamente de allowance, proporcionar un mensaje más claro
    if (error?.reason?.includes('allowance') || error?.message?.includes('allowance')) {
      logger.error('Failed to buy tickets - allowance issue', error);
      throw new Error('Insufficient USDT allowance. Please approve USDT spending first.');
    }
    logger.error('Failed to buy tickets', error);
    throw error;
  }
};

/**
 * Claim prize for tickets
 */
export const claimTickets = async (lotteryId: number, ticketIds: number[], brackets: number[]): Promise<string> => {
  try {
    await ensureCorrectNetwork();

    const lottery = await getLotteryContractWithSigner();
    if (!lottery) throw new Error('No signer available. Please try again.');
    logger.info('Claiming tickets', { lotteryId, ticketIds, brackets });
    const tx = await lottery.claimTickets(lotteryId, ticketIds, brackets);
    const receipt = await tx.wait();
    return receipt.hash;
  } catch (error) {
    logger.error('Failed to claim tickets', error);
    throw error;
  }
};

/**
 * Get current lottery ID
 * NOTA: Esta es una operación de solo lectura, NO requiere wallet conectada.
 * Usa directamente el RPC provider para evitar dependencias de MetaMask.
 */
export const getCurrentLotteryId = async (): Promise<number> => {
  try {
    // Usar directamente el contrato con RPC (sin verificar red del wallet)
    // Esto permite que usuarios sin wallet puedan ver los datos de la lotería
    const lottery = getLotteryContract();
    const id = await lottery.currentLotteryId();
    return Number(id);
  } catch (error: any) {
    // Si el error es de cambio de red, no loguear como error crítico
    if (error?.code === 'NETWORK_ERROR' ||
      error?.shortMessage?.includes('network changed') ||
      error?.message?.includes('network changed')) {
      logger.debug('Network changed during lottery ID check - will retry', {
        expectedChainId: config.chainId,
        error: error.shortMessage || error.message
      });
      return 0;
    }
    // Solo loguear como debug para no saturar la consola
    logger.debug('Failed to get current lottery id - this may be temporary', {
      error: error.message || error,
    });
    return 0;
  }
};

/**
 * View lottery information
 * NOTA: Esta es una operación de solo lectura, NO requiere wallet conectada.
 */
export const viewLottery = async (lotteryId: number): Promise<any> => {
  try {
    // Usar directamente el contrato con RPC (sin verificar red del wallet)
    const lottery = getLotteryContract();
    return await lottery.viewLottery(lotteryId);
  } catch (error: any) {
    // Si el error es de cambio de red, no loguear como error crítico
    if (error?.code === 'NETWORK_ERROR' || error?.shortMessage?.includes('network changed')) {
      logger.debug('Network changed during lottery view - will retry', {
        error: error.shortMessage || error.message
      });
      return null;
    }
    logger.debug('Failed to view lottery - this may be temporary', { lotteryId, error: error.message });
    return null;
  }
};

/**
 * View user tickets for lottery
 * NOTA: Esta es una operación de solo lectura usando la dirección del usuario.
 */
export const viewUserInfoForLotteryId = async (
  userAddress: string,
  lotteryId: number,
  cursor: number = 0,
  size: number = 100
): Promise<{
  ticketIds: bigint[];
  ticketNumbers: number[];
  ticketStatuses: boolean[];
  nextCursor: bigint;
} | null> => {
  try {
    // Usar directamente el contrato con RPC
    const lottery = getLotteryContract();
    const res = await lottery.viewUserInfoForLotteryId(userAddress, lotteryId, cursor, size);
    return {
      ticketIds: res[0],
      ticketNumbers: res[1].map((n: any) => Number(n)),
      ticketStatuses: res[2],
      nextCursor: res[3],
    };
  } catch (error: any) {
    // Si el error es de cambio de red, no loguear como error crítico
    if (error?.code === 'NETWORK_ERROR' || error?.shortMessage?.includes('network changed')) {
      logger.debug('Network changed during user tickets view - will retry', {
        error: error.shortMessage || error.message
      });
      return null;
    }
    logger.debug('Failed to view user tickets', { userAddress, lotteryId, error: error.message });
    return null;
  }
};

/**
 * Calculate total price for bulk tickets
 */
// Not supported on legacy contract
export const buyRandomTickets = async (_count: number): Promise<string> => {
  throw new Error('Random purchase not supported on current contract');
};

/**
 * Calculate real total price for bulk tickets from contract
 * This queries the contract's calculateTotalPriceForBulkTickets function
 * to get the EXACT price with discount applied
 * NOTA: Esta es una operación de solo lectura, NO requiere wallet conectada.
 * 
 * @param ticketCount - Number of tickets to purchase
 * @returns Total price in USDT (formatted string)
 * 
 * @example
 * const price = await calculateRealTotalPrice(10);
 * // Returns "48.33" for 10 tickets with default divisor of 300
 */
export const calculateRealTotalPrice = async (ticketCount: number): Promise<string> => {
  try {
    if (ticketCount <= 0) {
      return '0';
    }

    // Usar directamente el contrato con RPC (sin verificar red del wallet)
    const lottery = getLotteryContract();
    const currentId = await lottery.currentLotteryId();

    if (currentId === 0) {
      return '0';
    }

    const lotteryData = await lottery.viewLottery(currentId);
    const pricePerTicket = lotteryData.priceTicketInUsdt;
    const discountDivisor = lotteryData.discountDivisor;

    // Call the contract's public calculateTotalPriceForBulkTickets function
    const totalPriceWei = await lottery.calculateTotalPriceForBulkTickets(
      discountDivisor,
      pricePerTicket,
      ticketCount
    );

    const totalPriceFormatted = ethers.formatUnits(totalPriceWei, 18);

    logger.debug('Price calculated from contract', {
      ticketCount,
      totalPrice: totalPriceFormatted,
    });

    return totalPriceFormatted;
  } catch (error: any) {
    if (error?.code === 'NETWORK_ERROR' || error?.shortMessage?.includes('network changed')) {
      logger.debug('Network changed during price calculation - will retry');
      return '0';
    }
    logger.debug('Failed to calculate real total price', { ticketCount, error: error.message });
    return '0';
  }
};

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
export const calculateRealDiscount = async (
  ticketCount: number,
  ticketPrice: string
): Promise<number> => {
  try {
    if (ticketCount <= 1) {
      return 0; // No discount for 1 ticket
    }

    const totalReal = parseFloat(await calculateRealTotalPrice(ticketCount));

    if (totalReal === 0) {
      logger.warn('Could not calculate discount - total price is 0');
      return 0;
    }

    const totalWithoutDiscount = ticketCount * parseFloat(ticketPrice);
    const discountAmount = totalWithoutDiscount - totalReal;
    const discountPercentage = (discountAmount / totalWithoutDiscount) * 100;

    logger.debug('Discount calculated', {
      ticketCount,
      totalWithoutDiscount,
      totalReal,
      discountAmount,
      discountPercentage,
    });

    return Math.max(0, discountPercentage); // Ensure non-negative
  } catch (error) {
    logger.error('Failed to calculate real discount', error);
    return 0;
  }
};

// Export all contract helpers
export default {
  getLotteryContract,
  getLotteryContractWithSigner,
  getUsdtContract,
  getUsdtContractWithSigner,
  getTokenContract,
  checkUsdtAllowance,
  approveUsdtSpending,
  getUsdtBalance,
  buyTickets,
  buyRandomTickets,
  claimTickets,
  getCurrentLotteryId,
  viewLottery,
  viewUserInfoForLotteryId,
  calculateRealTotalPrice,
  calculateRealDiscount,
};

