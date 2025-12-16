/**
 * useWeb3 Hook
 * Custom hook for Web3 wallet connection and management
 */

import { useState, useEffect, useCallback } from 'react';
import { useWeb3React } from '@web3-react/core';
import { metaMask, metaMaskHooks } from '../utils/web3';
import { config, getCurrentNetwork } from '../config/environment';
import { isCorrectNetwork, switchNetwork, getBrowserProvider } from '../utils/ethers';
import { isMobile } from '../utils/mobileWallet';
import logger from '../utils/logger';
import { trackWalletConnect, trackWalletDisconnect, trackError } from '../utils/analytics';

export interface UseWeb3Return {
  // Connection state
  active: boolean;
  account: string | null;
  chainId: number | null;
  isWalletConnected: boolean;
  
  // Network info
  networkInfo: {
    currentNetwork: string;
    targetNetwork: string;
    isCorrectNetwork: boolean;
  };
  
  // Actions
  connectWallet: () => Promise<void>;
  disconnectWallet: () => Promise<void>;
  switchToCorrectNetwork: () => Promise<void>;
  
  // Loading/Error states
  loading: boolean;
  error: string | null;
  clearError: () => void;
}

/**
 * Custom hook for Web3 wallet management
 */
export const useWeb3 = (): UseWeb3Return => {
  const { account, chainId, isActive, provider } = useWeb3React();
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isCorrectNet, setIsCorrectNet] = useState(true);
  
  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Check if on correct network
  useEffect(() => {
    const checkNetwork = async () => {
      if (!isActive || !provider) {
        setIsCorrectNet(true);
        return;
      }

      try {
        const browserProvider = await getBrowserProvider();
        if (!browserProvider) {
          setIsCorrectNet(false);
          return;
        }

        const isCorrect = await isCorrectNetwork(browserProvider);
        setIsCorrectNet(isCorrect);
        
        logger.debug('Network check completed', {
          isCorrect,
          currentChainId: chainId,
          expectedChainId: config.chainId,
        });
      } catch (err: any) {
        logger.error('Failed to check network', err);
        setIsCorrectNet(false);
      }
    };

    checkNetwork();
  }, [isActive, provider, chainId]);

  // Auto-reconnect on page load
  useEffect(() => {
    const tryAutoConnect = async () => {
      try {
        // Check if previously connected
        const hasConnected = localStorage.getItem('wallet_connected');
        
        if (hasConnected === 'true' && !isActive) {
          logger.info('Auto-connecting wallet...');
          await metaMask.connectEagerly();
        }
      } catch (err: any) {
        logger.warn('Auto-connect failed', err);
        // Silently fail - user can manually connect
      }
    };

    tryAutoConnect();
  }, [isActive]);

  // Listen to account changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.ethereum) return;

    const handleAccountsChanged = (accounts: string[]) => {
      logger.info('Accounts changed', { accountCount: accounts.length });
      
      if (accounts.length === 0) {
        // User disconnected wallet
        localStorage.removeItem('wallet_connected');
        trackWalletDisconnect();
      } else {
        // Account changed, update connection
        logger.info('Account switched', { newAccount: accounts[0] });
      }
    };

    const handleChainChanged = (chainIdHex: string) => {
      const newChainId = parseInt(chainIdHex, 16);
      logger.info('Chain changed', { chainId: newChainId });
      
      // Update network check state without reloading
      setIsCorrectNet(newChainId === config.chainId);
      
      // Show feedback to user
      if (newChainId !== config.chainId) {
        logger.warn('Wrong network detected after chain change', {
          current: newChainId,
          expected: config.chainId
        });
      } else {
        logger.info('Connected to correct network');
      }
    };

    const handleDisconnect = () => {
      logger.info('Wallet disconnected');
      localStorage.removeItem('wallet_connected');
      trackWalletDisconnect();
    };

    (window.ethereum as any).on('accountsChanged', handleAccountsChanged);
    (window.ethereum as any).on('chainChanged', handleChainChanged);
    (window.ethereum as any).on('disconnect', handleDisconnect);

    return () => {
      if ((window.ethereum as any).removeListener) {
        (window.ethereum as any).removeListener('accountsChanged', handleAccountsChanged);
        (window.ethereum as any).removeListener('chainChanged', handleChainChanged);
        (window.ethereum as any).removeListener('disconnect', handleDisconnect);
      }
    };
  }, []);

  // Connect wallet
  const connectWallet = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      logger.info('Connecting wallet...', { isMobile: isMobile() });

      // Check if MetaMask is installed
      if (typeof window === 'undefined' || !window.ethereum) {
        const mobileMsg = isMobile() 
          ? 'Por favor instala MetaMask o Trust Wallet desde la App Store o Google Play'
          : 'Por favor instala MetaMask para continuar';
        throw new Error(mobileMsg);
      }

      // On mobile, give more time for wallet to respond
      const timeout = isMobile() ? 60000 : 30000;

      // Connect to MetaMask with timeout
      const connectPromise = metaMask.activate(config.chainId);
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Connection timeout. Please try again.')), timeout)
      );

      await Promise.race([connectPromise, timeoutPromise]);
      
      // Store connection state
      localStorage.setItem('wallet_connected', 'true');
      
      // Get connected account with timeout
      const accountsPromise = (window.ethereum as any).request({
        method: 'eth_requestAccounts',
      });
      const accountsTimeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Account request timeout')), timeout)
      );

      const accounts = await Promise.race([accountsPromise, accountsTimeoutPromise]) as string[];
      
      if (accounts && accounts.length > 0) {
        logger.info('Wallet connected successfully', {
          account: accounts[0],
          chainId: config.chainId,
          isMobile: isMobile(),
        });
        
        trackWalletConnect(accounts[0], 'MetaMask');
      }
      
    } catch (err: any) {
      logger.error('Failed to connect wallet', err);
      
      let errorMessage = 'Error connecting wallet';
      
      if (err.code === 4001) {
        errorMessage = isMobile() 
          ? 'Conexión rechazada. Por favor acepta la conexión en tu billetera'
          : 'Connection rejected by user';
      } else if (err.code === -32002) {
        errorMessage = isMobile()
          ? 'Ya hay una solicitud pendiente. Revisa tu billetera'
          : 'There is already a pending connection request. Please check your wallet';
      } else if (err.message?.includes('timeout')) {
        errorMessage = isMobile()
          ? 'Tiempo de espera agotado. Asegúrate de tener tu billetera abierta'
          : 'Connection timeout. Please try again.';
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      trackError('wallet_connection', errorMessage);
      
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  // Disconnect wallet
  const disconnectWallet = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      logger.info('Disconnecting wallet...');

      // Reset state first to immediately update UI
      await metaMask.resetState();
      
      // Also try deactivate if available
      try {
        if (metaMask.deactivate) {
          await metaMask.deactivate();
        }
      } catch (deactivateError) {
        // Ignore deactivate errors, resetState should be enough
        logger.debug('Deactivate error (ignored)', deactivateError);
      }
      
      // Clear connection state
      localStorage.removeItem('wallet_connected');
      
      logger.info('Wallet disconnected successfully');
      trackWalletDisconnect();
      
    } catch (err: any) {
      logger.error('Failed to disconnect wallet', err);
      setError('Error disconnecting wallet');
      // Still try to reset state even on error
      try {
        await metaMask.resetState();
        localStorage.removeItem('wallet_connected');
      } catch (resetError) {
        logger.error('Failed to reset state', resetError);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Switch to correct network
  const switchToCorrectNetwork = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      logger.info('Switching network...', { 
        targetChainId: config.chainId,
        isMobile: isMobile() 
      });

      // On mobile, give more time for network switch
      const timeout = isMobile() ? 60000 : 30000;
      
      const switchPromise = switchNetwork();
      const timeoutPromise = new Promise<boolean>((_, reject) =>
        setTimeout(() => reject(new Error('Network switch timeout')), timeout)
      );

      const success = await Promise.race([switchPromise, timeoutPromise]);
      
      if (success) {
        logger.info('Network switched successfully');
        setIsCorrectNet(true);
        // Clear error on success
        setError(null);
      } else {
        throw new Error('Could not switch network');
      }
      
    } catch (err: any) {
      logger.error('Failed to switch network', err);
      
      let errorMessage = 'Error switching network';
      
      if (err.code === 4001) {
        errorMessage = isMobile()
          ? 'Cambio de red rechazado. Por favor acepta el cambio en tu billetera'
          : 'Network switch rejected by user';
      } else if (err.message?.includes('timeout')) {
        errorMessage = isMobile()
          ? 'Tiempo de espera agotado. Por favor cambia la red manualmente en tu billetera'
          : 'Network switch timeout. Please try again.';
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      trackError('network_switch', errorMessage);
      
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  // Network info - show target network name, not current wallet network
  const networkInfo = {
    currentNetwork: chainId ? (chainId === 56 ? 'BSC Mainnet' : chainId === 97 ? 'BSC Testnet' : `Chain ${chainId}`) : 'Unknown',
    targetNetwork: config.chainId === 56 ? 'BSC Mainnet' : 'BSC Testnet',
    targetChainId: config.chainId,
    isCorrectNetwork: isCorrectNet,
  };

  return {
    // Connection state
    active: isActive,
    account: account || null,
    chainId: chainId || null,
    isWalletConnected: isActive && !!account,
    
    // Network info
    networkInfo,
    
    // Actions
    connectWallet,
    disconnectWallet,
    switchToCorrectNetwork,
    
    // Loading/Error states
    loading,
    error,
    clearError,
  };
};

export default useWeb3;

