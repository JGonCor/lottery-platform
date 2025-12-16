/**
 * ⚠️ DEPRECATED: Este slice está deprecado
 * 
 * Usa el hook useWeb3 en su lugar: import { useWeb3 } from '../hooks/useWeb3'
 * 
 * Este slice se mantiene solo por compatibilidad con el tipo AppStore.
 * Toda la lógica de conexión de billetera está ahora en:
 * - src/hooks/useWeb3.ts (hook principal)
 * - src/utils/web3.ts (conectores Web3React)
 * - src/utils/ethers.ts (provider manager)
 * 
 * NO uses los métodos de este slice directamente desde componentes.
 */

import { StateCreator } from 'zustand';
import { Contract, formatUnits, parseUnits } from 'ethers';
import type { AppStore, Web3Slice as Web3SliceInterface, User, ConnectionState } from '../types';

// Re-export the interface from types
export type { Web3SliceInterface as Web3Slice };
import { providerManager } from '../../utils/ethers';
import { contractValidator } from '../../utils/contractValidator';
import { rateLimiter } from '../../utils/rateLimiter';
import { config, isDevelopment } from '../../config/environment';
import logger from '../../utils/logger';
import TokenABI from '../../contracts/TokenABI.json';

// Enhanced Web3 error handling
class Web3Error extends Error {
  constructor(
    message: string,
    public code?: number,
    public data?: any
  ) {
    super(message);
    this.name = 'Web3Error';
  }
}

export const createWeb3Slice: StateCreator<
  AppStore,
  [['zustand/devtools', never], ['zustand/persist', unknown]],
  [],
  Web3SliceInterface
> = (set, get) => ({
  user: {
    address: '',
    usdtBalance: '0',
    isConnected: false,
    chainId: null,
    networkName: '',
  },
  connectionState: {
    isConnecting: false,
    isReconnecting: false,
    lastConnectionAttempt: 0,
    connectionError: null,
    provider: null,
  },
  isApproved: false,

  connectWallet: async (provider = 'metamask') => {
    const startTime = Date.now();

    set((state) => ({
      ...state,
      connectionState: {
        ...state.connectionState,
        isConnecting: true,
        connectionError: null,
        lastConnectionAttempt: startTime,
        provider: provider,
      },
      loading: {
        ...state.loading,
        global: true,
      }
    }));

    try {
      // Use the unified Web3 system from useWeb3 hook
      if (!(window.ethereum as any)?.request) {
        throw new Web3Error('No Web3 wallet detected. Please install MetaMask or another Web3 wallet.');
      }

      // Rate limiting check
      if (!rateLimiter.isAllowed('anonymous', 'wallet_connect')) {
        throw new Web3Error('Too many connection attempts. Please wait before trying again.');
      }

      // Request account access with timeout and validation
      const accountsResponse = await Promise.race([
        (window.ethereum as any).request({ method: 'eth_requestAccounts' }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Web3Error('Connection timeout')), 30000)
        )
      ]);

      // Validate response type
      if (!Array.isArray(accountsResponse) || accountsResponse.length === 0) {
        throw new Web3Error('No accounts found. Please unlock your wallet.');
      }

      const accounts = accountsResponse as string[];

      const account = accounts[0];

      // Initialize provider manager
      const browserProvider = providerManager.getBrowserProvider();
      if (!browserProvider) {
        throw new Web3Error('Failed to initialize provider');
      }

      const network = await browserProvider.getNetwork();
      const chainId = Number(network.chainId);

      // Verify network using provider manager
      const networkValidation = await providerManager.validateNetwork();
      if (!networkValidation.isCorrect) {
        const switched = await providerManager.switchNetwork();
        if (!switched) {
          throw new Web3Error('Failed to switch to correct network');
        }
      }

      // Validate contracts (no bloquear conexión si falla)
      try {
        const contractsValid = await contractValidator.validateAllContracts();
        if (!contractsValid.lottery) {
          logger.warn('Lottery contract validation failed', {
            address: config.contracts.lottery,
            chainId: config.chainId
          });
        }
        if (!contractsValid.usdt) {
          logger.warn('USDT contract validation failed', {
            address: config.contracts.usdt,
            chainId: config.chainId
          });
        }
        if (contractsValid.lottery && contractsValid.usdt) {
          logger.info('All contracts validated successfully');
        }
      } catch (validationError) {
        logger.error('Contract validation error (non-blocking)', validationError);
        // No bloquear la conexión si la validación falla
      }

      // Get USDT balance using new system
      const balance = await get().updateBalance();

      set((state) => ({
        ...state,
        user: {
          address: account,
          usdtBalance: balance || '0',
          isConnected: true,
          chainId,
          networkName: network.name || 'Unknown Network',
        },
        connectionState: {
          ...state.connectionState,
          isConnecting: false,
          connectionError: null,
        },
        loading: {
          ...state.loading,
          global: false,
        }
      }));

      // Record performance metric
      get().recordMetric('walletConnectionTime', Date.now() - startTime);

      // Check approval status
      await get().checkApproval();

      // Store connection state
      localStorage.setItem('wallet_connected', 'true');
      localStorage.setItem('wallet_provider', provider);
      localStorage.setItem('lastConnectionTime', Date.now().toString());
      localStorage.setItem('lastConnectedAddress', account);

      get().addNotification({
        type: 'success',
        title: 'Wallet Connected',
        message: `Successfully connected to ${account.slice(0, 6)}...${account.slice(-4)}`,
        autoClose: true,
        duration: 3000,
      });

    } catch (error) {
      const errorMessage = error instanceof Web3Error
        ? error.message
        : 'Failed to connect wallet. Please try again.';

      set((state) => ({
        ...state,
        connectionState: {
          ...state.connectionState,
          isConnecting: false,
          connectionError: errorMessage,
        },
        loading: {
          ...state.loading,
          global: false,
        }
      }));

      get().addNotification({
        type: 'error',
        title: 'Connection Failed',
        message: errorMessage,
        autoClose: true,
        duration: 5000,
      });

      throw error;
    }
  },

  disconnectWallet: async () => {
    try {
      set((state) => ({
        ...state,
        user: {
          address: '',
          usdtBalance: '0',
          isConnected: false,
          chainId: null,
          networkName: '',
        },
        connectionState: {
          isConnecting: false,
          isReconnecting: false,
          lastConnectionAttempt: 0,
          connectionError: null,
          provider: null,
        },
        isApproved: false,
      }));

      // Clear localStorage
      localStorage.removeItem('wallet_connected');
      localStorage.removeItem('wallet_provider');

      get().addNotification({
        type: 'info',
        title: 'Wallet Disconnected',
        message: 'Your wallet has been disconnected',
        autoClose: true,
        duration: 3000,
      });

    } catch (error) {
      logger.error('Error disconnecting wallet:', error);
    }
  },

  switchNetwork: async (chainId: number) => {
    if (!(window.ethereum as any)) {
      throw new Web3Error('No Web3 wallet detected. Please install MetaMask or another Web3 wallet.');
    }

    try {
      // Use provider manager for network switching
      const switched = await providerManager.switchNetwork();

      if (switched) {
        const browserProvider = providerManager.getBrowserProvider();
        if (browserProvider) {
          const network = await browserProvider.getNetwork();

          set((state) => ({
            ...state,
            user: {
              ...state.user,
              chainId: Number(network.chainId),
              networkName: network.name || 'Unknown Network',
            }
          }));
        }
      } else {
        throw new Web3Error('Could not switch network');
      }

    } catch (error: any) {
      logger.error('Network switch error:', error);
      throw new Web3Error('Could not switch network');
    }
  },

  approveUSDT: async (amount: string) => {
    const { user } = get();
    if (!user.isConnected) {
      throw new Web3Error('Wallet not connected. Please connect your wallet.');
    }

    set((state) => ({
      ...state,
      loading: {
        ...state.loading,
        approval: true,
      }
    }));

    try {
      const signer = providerManager.getSigner();
      if (!signer) {
        throw new Web3Error('Signer not available. Please try again.');
      }

      const signerInstance = await signer;
      const tokenContract = new Contract(
        config.contracts.usdt,
        TokenABI,
        signerInstance
      );

      const amountWei = parseUnits(amount, 18);

      const tx = await (tokenContract as any).approve(
        config.contracts.lottery,
        amountWei
      );

      const receipt = await tx.wait();

      if (receipt.status === 1) {
        set((state) => ({
          ...state,
          isApproved: true,
        }));

        get().addTransaction({
          hash: tx.hash,
          status: 'confirmed',
          type: 'approval',
        });

        get().addNotification({
          type: 'success',
          title: 'Approval Successful',
          message: 'USDT spending approved for lottery contract',
          autoClose: true,
          duration: 3000,
        });

        return tx.hash;
      } else {
        throw new Web3Error('Approval transaction failed. Please try again.');
      }

    } catch (error) {
      const errorMessage = error instanceof Web3Error
        ? error.message
        : 'Failed to approve USDT spending. Please try again.';

      get().addNotification({
        type: 'error',
        title: 'Approval Failed',
        message: errorMessage,
        autoClose: true,
        duration: 5000,
      });

      throw error;

    } finally {
      set((state) => ({
        ...state,
        loading: {
          ...state.loading,
          approval: false,
        }
      }));
    }
  },

  checkApproval: async () => {
    const { user } = get();
    if (!user.isConnected) {
      throw new Web3Error('Wallet not connected. Please connect your wallet.');
    }

    try {
      const provider = providerManager.getProvider();
      if (!provider) {
        throw new Web3Error('Provider not available. Please try again.');
      }

      const tokenContract = new Contract(
        config.contracts.usdt,
        TokenABI,
        provider
      );

      const allowance = await (tokenContract as any).allowance(
        user.address,
        config.contracts.lottery
      );

      const isApproved = BigInt(allowance || '0') > BigInt(0);

      set((state) => ({
        ...state,
        isApproved: isApproved,
      }));

      return isApproved;

    } catch (error) {
      logger.error('Error checking approval:', error);
      throw new Web3Error('Error checking approval. Please try again.');
    }
  },

  updateBalance: async () => {
    const { user } = get();
    if (!user.isConnected) {
      throw new Web3Error('Wallet not connected. Please connect your wallet.');
    }

    set((state) => ({
      ...state,
      loading: {
        ...state.loading,
        balance: true,
      }
    }));

    try {
      const provider = providerManager.getProvider();
      if (!provider) {
        throw new Web3Error('Provider not available. Please try again.');
      }

      const usdtAddress = config.contracts.usdt;

      // 🔒 SECURITY: Console.log only in development
      if (isDevelopment()) {
        logger.debug('web3Slice.updateBalance - Fetching balance', { usdtAddress, userAddress: user.address });
      }

      const tokenContract = new Contract(
        usdtAddress,
        TokenABI,
        provider
      );

      const balance = await (tokenContract as any).balanceOf(user.address);
      const balanceFormatted = formatUnits(balance || '0', 18);

      if (isDevelopment()) {
        logger.debug('web3Slice.updateBalance - Balance retrieved', {
          balanceFormatted,
          balanceRaw: balance.toString()
        });
      }

      set((state) => ({
        ...state,
        user: {
          ...state.user,
          usdtBalance: balanceFormatted,
        }
      }));

      return balanceFormatted;

    } catch (error: any) {
      console.error('❌ web3Slice.updateBalance - Error:', error);
      console.error('❌ web3Slice.updateBalance - Detalles:', {
        message: error.message,
        code: error.code,
        tokenAddress: config.contracts.usdt,
        userAddress: user.address
      });
      logger.error('Error updating balance:', error);
      return '0';

    } finally {
      set((state) => ({
        ...state,
        loading: {
          ...state.loading,
          balance: false,
        }
      }));
    }
  },
});