/**
 * Ethers.js Utility
 * Provider configuration and utilities
 */

import { ethers, BrowserProvider, JsonRpcProvider, Contract } from 'ethers';
import { config, getCurrentNetwork, isProduction, isDevelopment, isAllowedNetwork } from '../config/environment';
import logger from './logger';

// Types
export type { BrowserProvider, JsonRpcProvider, Contract };
export type ProviderLike = ethers.AbstractProvider;

/**
 * Get RPC URL for current network
 */
export const getRpcUrl = (): string => {
  const networkConfig = getCurrentNetwork();
  return config.chainId === 56 ? config.rpc.mainnet : config.rpc.testnet;
};

/**
 * Create a JSON-RPC provider (read-only)
 */
export const getProvider = (): ProviderLike => {
  const primary = getRpcUrl();
  // Asegurar que el fallback sea de la misma red (testnet o mainnet)
  let fallback = config.rpc.fallback || primary;

  // Si estamos en testnet, asegurar que el fallback también sea testnet
  if (config.chainId === 97 && fallback.includes('mainnet')) {
    fallback = config.rpc.testnet; // Usar testnet como fallback
  }
  // Si estamos en mainnet, asegurar que el fallback también sea mainnet
  if (config.chainId === 56 && fallback.includes('testnet')) {
    fallback = config.rpc.mainnet; // Usar mainnet como fallback
  }

  logger.debug('Creating fallback provider', { primary, fallback, chainId: config.chainId });

  try {
    const network = { chainId: config.chainId, name: getCurrentNetwork().name } as const;
    const providers = [
      new JsonRpcProvider(primary, network),
      ...(fallback && fallback !== primary ? [new JsonRpcProvider(fallback, network)] : []),
    ];

    // Use quorum 1 to accept first successful response
    const fp = new ethers.FallbackProvider(providers, 1);
    return fp;
  } catch (error) {
    logger.error('Failed to create fallback provider', error);
    // As a last resort, return single provider (may still work)
    return new JsonRpcProvider(primary, {
      chainId: config.chainId,
      name: getCurrentNetwork().name,
    });
  }
};

/**
 * Get browser provider from window.ethereum (for signing transactions)
 */
export const getBrowserProvider = async (): Promise<BrowserProvider | null> => {
  if (typeof window === 'undefined' || !window.ethereum) {
    logger.warn('No ethereum provider found in window');
    return null;
  }

  try {
    const provider = new BrowserProvider(window.ethereum as any);
    logger.debug('Browser provider created');
    return provider;
  } catch (error) {
    logger.error('Failed to create browser provider', error);
    return null;
  }
};

/**
 * Get signer from browser provider
 */
export const getSigner = async (): Promise<ethers.Signer | null> => {
  const provider = await getBrowserProvider();
  if (!provider) return null;

  try {
    const signer = await provider.getSigner();
    const address = await signer.getAddress();
    logger.debug('Signer obtained', { address });
    return signer;
  } catch (error) {
    logger.error('Failed to get signer', error);
    return null;
  }
};

/**
 * Validate Ethereum address
 */
export const isValidAddress = (address: string): boolean => {
  try {
    return ethers.isAddress(address);
  } catch {
    return false;
  }
};

/**
 * Format Ethereum address (checksummed)
 */
export const formatAddress = (address: string): string => {
  try {
    return ethers.getAddress(address);
  } catch {
    return address;
  }
};

/**
 * Shorten address for display
 */
export const shortenAddress = (address: string, chars: number = 4): string => {
  if (!isValidAddress(address)) return address;
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
};

/**
 * Format Wei to Ether
 */
export const formatEther = (wei: bigint | string): string => {
  try {
    return ethers.formatEther(wei);
  } catch (error) {
    logger.error('Failed to format ether', { wei, error });
    return '0';
  }
};

/**
 * Format Ether to Wei
 */
export const parseEther = (ether: string): bigint => {
  try {
    return ethers.parseEther(ether);
  } catch (error) {
    logger.error('Failed to parse ether', { ether, error });
    return BigInt(0);
  }
};

/**
 * Format units (for tokens with custom decimals)
 */
export const formatUnits = (value: bigint | string, decimals: number = 18): string => {
  try {
    return ethers.formatUnits(value, decimals);
  } catch (error) {
    logger.error('Failed to format units', { value, decimals, error });
    return '0';
  }
};

/**
 * Parse units (for tokens with custom decimals)
 */
export const parseUnits = (value: string, decimals: number = 18): bigint => {
  try {
    return ethers.parseUnits(value, decimals);
  } catch (error) {
    logger.error('Failed to parse units', { value, decimals, error });
    return BigInt(0);
  }
};

/**
 * Get current block number
 */
export const getBlockNumber = async (): Promise<number> => {
  try {
    const provider = getProvider();
    const blockNumber = await provider.getBlockNumber();
    logger.debug('Current block number', { blockNumber });
    return blockNumber;
  } catch (error) {
    logger.error('Failed to get block number', error);
    return 0;
  }
};

/**
 * Get current gas price
 */
export const getGasPrice = async (): Promise<bigint> => {
  try {
    const provider = getProvider();
    const feeData = await provider.getFeeData();
    const gasPrice = feeData.gasPrice || BigInt(0);
    logger.debug('Current gas price', { gasPrice: gasPrice.toString() });
    return gasPrice;
  } catch (error) {
    logger.error('Failed to get gas price', error);
    return BigInt(0);
  }
};

/**
 * Get balance of an address
 */
export const getBalance = async (address: string): Promise<string> => {
  if (!isValidAddress(address)) {
    logger.warn('Invalid address for balance check', { address });
    return '0';
  }

  try {
    const provider = getProvider();
    const balance = await provider.getBalance(address);
    return formatEther(balance);
  } catch (error) {
    logger.error('Failed to get balance', { address, error });
    return '0';
  }
};

/**
 * Wait for transaction receipt
 */
export const waitForTransaction = async (
  txHash: string,
  confirmations: number = 1
): Promise<ethers.TransactionReceipt | null> => {
  try {
    const provider = getProvider();
    logger.debug('Waiting for transaction', { txHash, confirmations });

    const receipt = await provider.waitForTransaction(txHash, confirmations);

    if (receipt) {
      logger.info('Transaction confirmed', {
        txHash,
        blockNumber: receipt.blockNumber,
        status: receipt.status,
      });
    }

    return receipt;
  } catch (error) {
    logger.error('Failed to wait for transaction', { txHash, error });
    return null;
  }
};

/**
 * Estimate gas for transaction
 */
export const estimateGas = async (
  contract: Contract,
  method: string,
  args: any[]
): Promise<bigint> => {
  try {
    const gasEstimate = await contract[method].estimateGas(...args);
    logger.debug('Gas estimated', { method, gasEstimate: gasEstimate.toString() });

    // Add 20% buffer
    return (gasEstimate * BigInt(120)) / BigInt(100);
  } catch (error) {
    logger.error('Failed to estimate gas', { method, args, error });
    throw error;
  }
};

/**
 * Check if network is correct
 */
export const isCorrectNetwork = async (provider: BrowserProvider): Promise<boolean> => {
  try {
    const network = await provider.getNetwork();
    const currentChainId = Number(network.chainId);
    const isCorrect = currentChainId === config.chainId;

    logger.debug('Network check', {
      currentChainId,
      expectedChainId: config.chainId,
      isCorrect,
    });

    return isCorrect;
  } catch (error) {
    logger.error('Failed to check network', error);
    return false;
  }
};

/**
 * Switch to correct network
 * 🔒 SECURITY: Respects environment isolation
 */
export const switchNetwork = async (): Promise<boolean> => {
  // 🔒 SECURITY: Block network switching in production
  if (isProduction()) {
    logger.warn('Network switching is disabled in production environment');
    return false;
  }

  // 🔒 SECURITY: Validate that target network is allowed
  if (!isAllowedNetwork(config.chainId)) {
    logger.error('Target network is not allowed in current environment', {
      chainId: config.chainId,
      environment: config.environment
    });
    return false;
  }

  if (typeof window === 'undefined' || !window.ethereum) {
    logger.error('No ethereum provider available');
    return false;
  }

  const networkConfig = getCurrentNetwork();
  const chainIdHex = `0x${config.chainId.toString(16)}`;

  try {
    await (window.ethereum as any).request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: chainIdHex }],
    });

    logger.info('Network switched successfully', { chainId: config.chainId });
    return true;
  } catch (switchError: any) {
    // This error code indicates that the chain has not been added to MetaMask
    if (switchError.code === 4902) {
      try {
        await (window.ethereum as any).request({
          method: 'wallet_addEthereumChain',
          params: [
            {
              chainId: chainIdHex,
              chainName: networkConfig.name,
              nativeCurrency: networkConfig.nativeCurrency,
              rpcUrls: [networkConfig.rpcUrl],
              blockExplorerUrls: [networkConfig.blockExplorer],
            },
          ],
        });

        logger.info('Network added and switched successfully', { chainId: config.chainId });
        return true;
      } catch (addError) {
        logger.error('Failed to add network', addError);
        return false;
      }
    }

    logger.error('Failed to switch network', switchError);
    return false;
  }
};

/**
 * Provider Manager
 * Maneja instancias de provider de forma centralizada
 */
class ProviderManager {
  private browserProvider: BrowserProvider | null = null;
  private jsonRpcProvider: JsonRpcProvider | null = null;

  /**
   * Get or create JSON-RPC provider
   */
  getProvider(): JsonRpcProvider {
    if (!this.jsonRpcProvider) {
      this.jsonRpcProvider = getProvider() as JsonRpcProvider;
    }
    return this.jsonRpcProvider;
  }

  /**
   * Get or create browser provider
   */
  getBrowserProvider(): BrowserProvider | null {
    if (typeof window === 'undefined' || !window.ethereum) {
      return null;
    }

    if (!this.browserProvider) {
      try {
        this.browserProvider = new BrowserProvider(window.ethereum as any);
      } catch (error) {
        logger.error('Failed to create browser provider', error);
        return null;
      }
    }

    return this.browserProvider;
  }

  /**
   * Get signer from browser provider
   */
  async getSigner(): Promise<ethers.Signer | null> {
    const provider = this.getBrowserProvider();
    if (!provider) return null;

    try {
      return await provider.getSigner();
    } catch (error) {
      logger.error('Failed to get signer', error);
      return null;
    }
  }

  /**
   * Validate network
   */
  async validateNetwork(): Promise<{ isCorrect: boolean; currentChainId?: number }> {
    const provider = this.getBrowserProvider();
    if (!provider) {
      return { isCorrect: false };
    }

    try {
      const network = await provider.getNetwork();
      const currentChainId = Number(network.chainId);
      const isCorrect = currentChainId === config.chainId;

      return { isCorrect, currentChainId };
    } catch (error) {
      logger.error('Failed to validate network', error);
      return { isCorrect: false };
    }
  }

  /**
   * Switch network
   */
  async switchNetwork(): Promise<boolean> {
    return await switchNetwork();
  }

  /**
   * Reset providers (útil para reconexión)
   */
  reset(): void {
    this.browserProvider = null;
    this.jsonRpcProvider = null;
    logger.debug('Provider manager reset');
  }
}

// Export provider manager singleton
export const providerManager = new ProviderManager();

// Re-export ethers for convenience
export { ethers };

export default {
  getProvider,
  getBrowserProvider,
  getSigner,
  isValidAddress,
  formatAddress,
  shortenAddress,
  formatEther,
  parseEther,
  formatUnits,
  parseUnits,
  getBlockNumber,
  getGasPrice,
  getBalance,
  waitForTransaction,
  estimateGas,
  isCorrectNetwork,
  switchNetwork,
  providerManager,
  ethers,
};

