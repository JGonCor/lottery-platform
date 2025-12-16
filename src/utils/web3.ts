/**
 * Web3 Utility
 * Web3React connectors and utilities
 */

import { initializeConnector } from '@web3-react/core';
import { MetaMask } from '@web3-react/metamask';
import { config } from '../config/environment';
import logger from './logger';

// Initialize MetaMask connector
export const [metaMask, metaMaskHooks] = initializeConnector<MetaMask>(
  (actions) => new MetaMask({ actions })
);

// Export connectors array for Web3ReactProvider
export const connectors: [MetaMask, typeof metaMaskHooks][] = [
  [metaMask, metaMaskHooks],
];

/**
 * Connect to MetaMask
 */
export const connectMetaMask = async (): Promise<void> => {
  try {
    logger.info('Connecting to MetaMask...');
    await metaMask.activate(config.chainId);
    logger.info('MetaMask connected successfully');
  } catch (error: any) {
    logger.error('Failed to connect MetaMask', error);
    throw new Error(error.message || 'Failed to connect to MetaMask');
  }
};

/**
 * Disconnect from MetaMask
 */
export const disconnectMetaMask = async (): Promise<void> => {
  try {
    logger.info('Disconnecting from MetaMask...');
    
    if (metaMask.deactivate) {
      await metaMask.deactivate();
    } else {
      await metaMask.resetState();
    }
    
    logger.info('MetaMask disconnected successfully');
  } catch (error) {
    logger.error('Failed to disconnect MetaMask', error);
    throw error;
  }
};

/**
 * Check if MetaMask is installed
 */
export const isMetaMaskInstalled = (): boolean => {
  return typeof window !== 'undefined' && typeof window.ethereum !== 'undefined';
};

/**
 * Get current account from MetaMask hooks
 */
export const useAccount = (): string | undefined => {
  return metaMaskHooks.useAccount();
};

/**
 * Get current chain ID from MetaMask hooks
 */
export const useChainId = (): number | undefined => {
  return metaMaskHooks.useChainId();
};

/**
 * Check if connected from MetaMask hooks
 */
export const useIsActive = (): boolean => {
  return metaMaskHooks.useIsActive();
};

/**
 * Get provider from MetaMask hooks
 */
export const useProvider = () => {
  return metaMaskHooks.useProvider();
};

/**
 * Request accounts from MetaMask
 */
export const requestAccounts = async (): Promise<string[]> => {
  if (!isMetaMaskInstalled()) {
    throw new Error('MetaMask is not installed');
  }

  try {
    const accounts = await (window.ethereum as any).request({
      method: 'eth_requestAccounts',
    });
    
    logger.debug('Accounts requested', { count: accounts.length });
    return accounts;
  } catch (error) {
    logger.error('Failed to request accounts', error);
    throw error;
  }
};

/**
 * Add token to MetaMask
 */
export const addTokenToMetaMask = async (
  address: string,
  symbol: string,
  decimals: number = 18,
  image?: string
): Promise<boolean> => {
  if (!isMetaMaskInstalled()) {
    logger.warn('MetaMask not installed, cannot add token');
    return false;
  }

  try {
    const wasAdded = await (window.ethereum as any).request({
      method: 'wallet_watchAsset',
      params: {
        type: 'ERC20',
        options: {
          address,
          symbol,
          decimals,
          image,
        },
      },
    });

    logger.info('Token add result', { symbol, wasAdded });
    return wasAdded as boolean;
  } catch (error) {
    logger.error('Failed to add token to MetaMask', error);
    return false;
  }
};

/**
 * Switch to BSC network
 */
export const switchToBSC = async (): Promise<boolean> => {
  if (!isMetaMaskInstalled()) {
    logger.error('MetaMask not installed');
    return false;
  }

  const chainId = config.chainId;
  const chainIdHex = `0x${chainId.toString(16)}`;

  try {
    await (window.ethereum as any).request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: chainIdHex }],
    });

    logger.info('Switched to BSC network', { chainId });
    return true;
  } catch (switchError: any) {
    // Chain not added to MetaMask
    if (switchError.code === 4902) {
      try {
        const networkConfig = {
          chainId: chainIdHex,
          chainName: chainId === 56 ? 'BNB Smart Chain' : 'BNB Smart Chain Testnet',
          nativeCurrency: {
            name: 'BNB',
            symbol: 'BNB',
            decimals: 18,
          },
          rpcUrls: [chainId === 56 ? config.rpc.mainnet : config.rpc.testnet],
          blockExplorerUrls: [
            chainId === 56 ? 'https://bscscan.com' : 'https://testnet.bscscan.com',
          ],
        };

        await (window.ethereum as any).request({
          method: 'wallet_addEthereumChain',
          params: [networkConfig],
        });

        logger.info('BSC network added and switched', { chainId });
        return true;
      } catch (addError) {
        logger.error('Failed to add BSC network', addError);
        return false;
      }
    }

    logger.error('Failed to switch to BSC network', switchError);
    return false;
  }
};

/**
 * Listen to account changes
 */
export const onAccountsChanged = (callback: (accounts: string[]) => void): void => {
  if (!isMetaMaskInstalled()) return;

  (window.ethereum as any).on('accountsChanged', callback);
  logger.debug('Listening to account changes');
};

/**
 * Listen to chain changes
 */
export const onChainChanged = (callback: (chainId: string) => void): void => {
  if (!isMetaMaskInstalled()) return;

  (window.ethereum as any).on('chainChanged', callback);
  logger.debug('Listening to chain changes');
};

/**
 * Remove account change listener
 */
export const removeAccountsChangedListener = (callback: (accounts: string[]) => void): void => {
  if (!isMetaMaskInstalled()) return;

  (window.ethereum as any).removeListener('accountsChanged', callback);
};

/**
 * Remove chain change listener
 */
export const removeChainChangedListener = (callback: (chainId: string) => void): void => {
  if (!isMetaMaskInstalled()) return;

  (window.ethereum as any).removeListener('chainChanged', callback);
};

/**
 * Format address for display
 */
export const formatAddress = (address: string, chars: number = 4): string => {
  if (!address || address.length < 10) return address;
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
};

// Export default
export default {
  metaMask,
  metaMaskHooks,
  connectors,
  connectMetaMask,
  disconnectMetaMask,
  isMetaMaskInstalled,
  requestAccounts,
  addTokenToMetaMask,
  switchToBSC,
  onAccountsChanged,
  onChainChanged,
  removeAccountsChangedListener,
  removeChainChangedListener,
  formatAddress,
};

