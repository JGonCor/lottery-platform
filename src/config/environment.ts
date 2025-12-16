/**
 * Environment Configuration
 * Centralizes all environment-specific configuration for the lottery platform
 */

// Type definitions
export interface NetworkConfig {
  name: string;
  chainId: number;
  rpcUrl: string;
  blockExplorerUrl: string;
}

export interface AppConfig {
  environment: string;
  network: string;
  chainId: number;
  contracts: {
    lottery: string;
    usdt: string;
  };
  rpc: {
    mainnet: string;
    testnet: string;
    fallback: string;
  };
  app: {
    name: string;
    domain: string;
    ownerAddress: string;
    ticketPrice: number;
    maxTicketsPerPurchase: number;
    drawFrequency: number;
  };
  features: {
    bulkDiscounts: boolean;
    notifications: boolean;
    multiWallet: boolean;
    rateLimiting: boolean;
    analytics: boolean;
    errorTracking: boolean;
  };
  security: {
    rateLimiting: boolean;
    inputSanitization: boolean;
    contractValidation: boolean;
    securityMonitoring: boolean;
  };
  graphql: {
    httpEndpoint: string;
    wsEndpoint: string;
    enabled: boolean;
    cacheTimeout: number;
  };
  analytics: {
    vercelId?: string;
    sentryDsn?: string;
    customEndpoint?: string;
  };
}

// Network configurations - URLs are loaded from environment variables
const getNetworkRpc = (chainId: number): string => {
  if (chainId === 56) {
    const rpc = getEnvVar('REACT_APP_BSC_MAINNET_RPC', '');
    if (!rpc) {
      throw new Error('REACT_APP_BSC_MAINNET_RPC is required for mainnet');
    }
    return rpc;
  }
  const rpc = getEnvVar('REACT_APP_BSC_TESTNET_RPC', '');
  if (!rpc) {
    throw new Error('REACT_APP_BSC_TESTNET_RPC is required for testnet');
  }
  return rpc;
};

export const NETWORKS: Record<number, NetworkConfig> = {
  56: {
    name: 'BSC Mainnet',
    chainId: 56,
    rpcUrl: '', // Will be loaded dynamically
    blockExplorerUrl: 'https://bscscan.com',
  },
  97: {
    name: 'BSC Testnet',
    chainId: 97,
    rpcUrl: '', // Will be loaded dynamically
    blockExplorerUrl: 'https://testnet.bscscan.com',
  },
};

// Helper to get environment variable
// SECURITY: No localStorage fallback for sensitive config - env vars only
const getEnvVar = (key: string, defaultValue: string = ''): string => {
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key] as string;
  }
  return defaultValue;
};

const getEnvNumber = (key: string, defaultValue: number): number => {
  const value = getEnvVar(key, defaultValue.toString());
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? defaultValue : parsed;
};

const getEnvBool = (key: string, defaultValue: boolean): boolean => {
  const value = getEnvVar(key, defaultValue.toString());
  return value.toLowerCase() === 'true' || value === '1';
};

// Get core configuration values
const getConfigValue = () => {
  const environment = getEnvVar('REACT_APP_ENVIRONMENT', 'development');
  const network = getEnvVar('REACT_APP_NETWORK', environment === 'production' ? 'mainnet' : 'testnet');
  const chainId = getEnvNumber('REACT_APP_CHAIN_ID', network === 'mainnet' ? 56 : 97);

  return {
    environment,
    network,
    chainId,
  };
};

// Load contract addresses - NO DEFAULT VALUES, must be set in environment
// SECURITY: Removes localStorage manipulation to prevent client-side tampering
const loadContractAddresses = (): { lottery: string; usdt: string } => {
  const lottery = getEnvVar('REACT_APP_LOTTERY_CONTRACT_ADDRESS', '').trim();
  const usdt = getEnvVar('REACT_APP_USDT_CONTRACT_ADDRESS', '').trim();

  // Validate addresses are present in production
  if (getEnvVar('REACT_APP_ENVIRONMENT', '') === 'production') {
    if (!lottery) {
      console.error('CRITICAL: REACT_APP_LOTTERY_CONTRACT_ADDRESS is required in production');
    }
    if (!usdt) {
      console.error('CRITICAL: REACT_APP_USDT_CONTRACT_ADDRESS is required in production');
    }
  }

  return { lottery, usdt };
};

const coreConfig = getConfigValue();
const contractAddresses = loadContractAddresses();

// Main configuration object
export let config: AppConfig = {
  ...coreConfig,

  contracts: {
    lottery: contractAddresses.lottery,
    usdt: contractAddresses.usdt,
  },

  rpc: {
    mainnet: getEnvVar('REACT_APP_BSC_MAINNET_RPC', ''),
    testnet: getEnvVar('REACT_APP_BSC_TESTNET_RPC', ''),
    fallback: getEnvVar('REACT_APP_FALLBACK_RPC', ''),
  },

  app: {
    name: getEnvVar('REACT_APP_APP_NAME', 'Nexus Lottery'),
    domain: getEnvVar('REACT_APP_DOMAIN', 'nexuslottery.site'),
    ownerAddress: getEnvVar('REACT_APP_OWNER_ADDRESS', ''),
    ticketPrice: getEnvNumber('REACT_APP_TICKET_PRICE', 5),
    maxTicketsPerPurchase: getEnvNumber('REACT_APP_MAX_TICKETS_PER_PURCHASE', 10),
    drawFrequency: getEnvNumber('REACT_APP_DRAW_FREQUENCY', 7200),
  },

  features: {
    bulkDiscounts: getEnvBool('REACT_APP_ENABLE_BULK_DISCOUNTS', true),
    notifications: getEnvBool('REACT_APP_ENABLE_NOTIFICATIONS', true),
    multiWallet: getEnvBool('REACT_APP_ENABLE_MULTI_WALLET', true),
    rateLimiting: getEnvBool('REACT_APP_ENABLE_RATE_LIMITING', true),
    analytics: getEnvBool('REACT_APP_ENABLE_ANALYTICS', true),
    errorTracking: getEnvBool('REACT_APP_ENABLE_ERROR_TRACKING', true),
  },

  security: {
    rateLimiting: getEnvBool('REACT_APP_ENABLE_RATE_LIMITING', true),
    inputSanitization: getEnvBool('REACT_APP_ENABLE_INPUT_SANITIZATION', true),
    contractValidation: getEnvBool('REACT_APP_ENABLE_CONTRACT_VALIDATION', true),
    securityMonitoring: getEnvBool('REACT_APP_ENABLE_SECURITY_MONITORING', true),
  },

  graphql: {
    httpEndpoint: getEnvVar('REACT_APP_GRAPH_HTTP_ENDPOINT', ''),
    wsEndpoint: getEnvVar('REACT_APP_GRAPH_WS_ENDPOINT', ''),
    enabled: getEnvBool('REACT_APP_ENABLE_GRAPHQL', false),
    cacheTimeout: getEnvNumber('REACT_APP_GRAPH_CACHE_TIMEOUT', 30000),
  },

  analytics: {
    vercelId: getEnvVar('REACT_APP_VERCEL_ANALYTICS_ID'),
    sentryDsn: getEnvVar('REACT_APP_SENTRY_DSN'),
    customEndpoint: getEnvVar('REACT_APP_ANALYTICS_ENDPOINT'),
  },
};

// Function to update network configuration at runtime
export const updateNetworkConfig = (newChainId: number): void => {
  const newNetwork = newChainId === 56 ? 'mainnet' : 'testnet';
  localStorage.setItem('REACT_APP_CHAIN_ID', newChainId.toString());
  localStorage.setItem('REACT_APP_NETWORK', newNetwork);

  config.chainId = newChainId;
  config.network = newNetwork;
};

// Get current network config
export const getCurrentNetwork = (): NetworkConfig => {
  return NETWORKS[config.chainId] || NETWORKS[56];
};

// Validation
export const validateConfig = (): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];

  const isValidEthereumAddress = (address: string): boolean => {
    if (!address || address.trim() === '') return false;
    return /^0x[a-fA-F0-9]{40}$/.test(address);
  };

  if (!config.contracts.lottery || !isValidEthereumAddress(config.contracts.lottery)) {
    errors.push('REACT_APP_LOTTERY_CONTRACT_ADDRESS is not configured or invalid');
  }

  if (!config.contracts.usdt || !isValidEthereumAddress(config.contracts.usdt)) {
    errors.push('REACT_APP_USDT_CONTRACT_ADDRESS is not configured or invalid');
  }

  if (![56, 97].includes(config.chainId)) {
    errors.push('REACT_APP_CHAIN_ID must be 56 (mainnet) or 97 (testnet)');
  }

  if (!config.rpc.mainnet || !config.rpc.testnet) {
    errors.push('RPCs are not configured correctly');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

// Helper functions
export const isDevelopment = (): boolean => config.environment === 'development';
export const isProduction = (): boolean => config.environment === 'production';
export const isTestnet = (): boolean => config.network === 'testnet';
export const isMainnet = (): boolean => config.network === 'mainnet';

/**
 * 🔒 SECURITY: Environment Isolation
 * Validates if a network is allowed in the current environment
 * Production ONLY allows mainnet (56), Development ONLY allows testnet (97)
 */
export const isAllowedNetwork = (chainId: number): boolean => {
  if (isProduction()) {
    // Production: ONLY mainnet
    return chainId === 56;
  }
  // Development: ONLY testnet
  return chainId === 97;
};

/**
 * 🔒 SECURITY: Network Switching Control
 * Determines if network switching is allowed in current environment
 * Returns false in production (network is locked to mainnet)
 */
export const canSwitchNetwork = (): boolean => {
  // Network switching is DISABLED in production
  // Users cannot change from mainnet
  return !isProduction();
};

// Debug info (only in development/testnet)
if (isDevelopment() || isTestnet()) {
  console.log('🔧 Environment Config:', {
    environment: config.environment,
    network: config.network,
    chainId: config.chainId,
    lotteryContract: config.contracts.lottery,
    usdtContract: config.contracts.usdt,
    rpcUrl: config.chainId === 56 ? config.rpc.mainnet : config.rpc.testnet,
    fallbackRpc: config.rpc.fallback,
  });

  if (typeof process !== 'undefined' && process.env) {
    console.log('📦 Process.env values:', {
      REACT_APP_NETWORK: process.env.REACT_APP_NETWORK,
      REACT_APP_CHAIN_ID: process.env.REACT_APP_CHAIN_ID,
      REACT_APP_LOTTERY_CONTRACT_ADDRESS: process.env.REACT_APP_LOTTERY_CONTRACT_ADDRESS,
      REACT_APP_USDT_CONTRACT_ADDRESS: process.env.REACT_APP_USDT_CONTRACT_ADDRESS,
    });
  }

  if (typeof window !== 'undefined' && window.localStorage) {
    const storedLottery = localStorage.getItem('REACT_APP_LOTTERY_CONTRACT_ADDRESS');
    const storedUsdt = localStorage.getItem('REACT_APP_USDT_CONTRACT_ADDRESS');
    console.log('💾 LocalStorage values:', {
      REACT_APP_LOTTERY_CONTRACT_ADDRESS: storedLottery,
      REACT_APP_USDT_CONTRACT_ADDRESS: storedUsdt,
    });
  }

  const validation = validateConfig();
  if (!validation.valid) {
    console.warn('⚠️ Configuration Errors:', validation.errors);
  } else {
    console.log('✅ Configuration is valid');
  }
}

export default config;
