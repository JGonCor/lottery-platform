"use strict";
/**
 * Environment Configuration
 * Centralizes all environment-specific configuration for the lottery platform
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.canSwitchNetwork = exports.isAllowedNetwork = exports.isMainnet = exports.isTestnet = exports.isProduction = exports.isDevelopment = exports.validateConfig = exports.getCurrentNetwork = exports.updateNetworkConfig = exports.config = exports.NETWORKS = void 0;
// Network configurations
exports.NETWORKS = {
    56: {
        name: 'BSC Mainnet',
        chainId: 56,
        rpcUrl: 'https://bsc-dataseed.binance.org/',
        blockExplorerUrl: 'https://bscscan.com',
    },
    97: {
        name: 'BSC Testnet',
        chainId: 97,
        rpcUrl: 'https://data-seed-prebsc-1-s1.binance.org:8545/',
        blockExplorerUrl: 'https://testnet.bscscan.com',
    },
};
// Helper to get environment variable
const getEnvVar = (key, defaultValue = '') => {
    // Priority: process.env > localStorage > default
    if (typeof process !== 'undefined' && process.env && process.env[key]) {
        return process.env[key];
    }
    if (typeof window !== 'undefined' && window.localStorage) {
        const stored = localStorage.getItem(key);
        if (stored && stored.trim() !== '') {
            return stored;
        }
    }
    return defaultValue;
};
const getEnvNumber = (key, defaultValue) => {
    const value = getEnvVar(key, defaultValue.toString());
    const parsed = parseInt(value, 10);
    return isNaN(parsed) ? defaultValue : parsed;
};
const getEnvBool = (key, defaultValue) => {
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
// Load contract addresses with proper defaults
const loadContractAddresses = () => {
    const chainId = getEnvNumber('REACT_APP_CHAIN_ID', 56);
    let lottery = getEnvVar('REACT_APP_LOTTERY_CONTRACT_ADDRESS', '').trim();
    let usdt = getEnvVar('REACT_APP_USDT_CONTRACT_ADDRESS', '').trim();
    // Persist resolved values for UX convenience (sin forzar overrides)
    if (typeof window !== 'undefined' && window.localStorage) {
        if (lottery) {
            localStorage.setItem('REACT_APP_LOTTERY_CONTRACT_ADDRESS', lottery);
        }
        if (usdt) {
            localStorage.setItem('REACT_APP_USDT_CONTRACT_ADDRESS', usdt);
        }
    }
    return { lottery, usdt };
};
// Main configuration object
exports.config = {
    ...getConfigValue(),
    contracts: (() => {
        const addresses = loadContractAddresses();
        return {
            lottery: addresses.lottery,
            usdt: addresses.usdt,
        };
    })(),
    rpc: {
        mainnet: getEnvVar('REACT_APP_BSC_MAINNET_RPC', 'https://bsc-dataseed.binance.org/'),
        testnet: getEnvVar('REACT_APP_BSC_TESTNET_RPC', 'https://data-seed-prebsc-1-s1.binance.org:8545/'),
        fallback: getEnvVar('REACT_APP_FALLBACK_RPC', 'https://bsc-dataseed1.defibit.io/'),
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
    analytics: {
        vercelId: getEnvVar('REACT_APP_VERCEL_ANALYTICS_ID'),
        sentryDsn: getEnvVar('REACT_APP_SENTRY_DSN'),
        customEndpoint: getEnvVar('REACT_APP_ANALYTICS_ENDPOINT'),
    },
};
// Function to update network configuration at runtime
const updateNetworkConfig = (newChainId) => {
    const newNetwork = newChainId === 56 ? 'mainnet' : 'testnet';
    localStorage.setItem('REACT_APP_CHAIN_ID', newChainId.toString());
    localStorage.setItem('REACT_APP_NETWORK', newNetwork);
    exports.config.chainId = newChainId;
    exports.config.network = newNetwork;
};
exports.updateNetworkConfig = updateNetworkConfig;
// Get current network config
const getCurrentNetwork = () => {
    return exports.NETWORKS[exports.config.chainId] || exports.NETWORKS[56];
};
exports.getCurrentNetwork = getCurrentNetwork;
// Validation
const validateConfig = () => {
    const errors = [];
    const isValidEthereumAddress = (address) => {
        if (!address || address.trim() === '')
            return false;
        return /^0x[a-fA-F0-9]{40}$/.test(address);
    };
    if (!exports.config.contracts.lottery || !isValidEthereumAddress(exports.config.contracts.lottery)) {
        errors.push('REACT_APP_LOTTERY_CONTRACT_ADDRESS is not configured or invalid');
    }
    if (!exports.config.contracts.usdt || !isValidEthereumAddress(exports.config.contracts.usdt)) {
        errors.push('REACT_APP_USDT_CONTRACT_ADDRESS is not configured or invalid');
    }
    if (![56, 97].includes(exports.config.chainId)) {
        errors.push('REACT_APP_CHAIN_ID must be 56 (mainnet) or 97 (testnet)');
    }
    if (!exports.config.rpc.mainnet || !exports.config.rpc.testnet) {
        errors.push('RPCs are not configured correctly');
    }
    return {
        valid: errors.length === 0,
        errors,
    };
};
exports.validateConfig = validateConfig;
// Helper functions
const isDevelopment = () => exports.config.environment === 'development';
exports.isDevelopment = isDevelopment;
const isProduction = () => exports.config.environment === 'production';
exports.isProduction = isProduction;
const isTestnet = () => exports.config.network === 'testnet';
exports.isTestnet = isTestnet;
const isMainnet = () => exports.config.network === 'mainnet';
exports.isMainnet = isMainnet;
/**
 * 🔒 SECURITY: Environment Isolation
 * Validates if a network is allowed in the current environment
 * Production ONLY allows mainnet (56), Development ONLY allows testnet (97)
 */
const isAllowedNetwork = (chainId) => {
    if ((0, exports.isProduction)()) {
        // Production: ONLY mainnet
        return chainId === 56;
    }
    // Development: ONLY testnet
    return chainId === 97;
};
exports.isAllowedNetwork = isAllowedNetwork;
/**
 * 🔒 SECURITY: Network Switching Control
 * Determines if network switching is allowed in current environment
 * Returns false in production (network is locked to mainnet)
 */
const canSwitchNetwork = () => {
    // Network switching is DISABLED in production
    // Users cannot change from mainnet
    return !(0, exports.isProduction)();
};
exports.canSwitchNetwork = canSwitchNetwork;
// Debug info (only in development/testnet)
if ((0, exports.isDevelopment)() || (0, exports.isTestnet)()) {
    console.log('🔧 Environment Config:', {
        environment: exports.config.environment,
        network: exports.config.network,
        chainId: exports.config.chainId,
        lotteryContract: exports.config.contracts.lottery,
        usdtContract: exports.config.contracts.usdt,
        rpcUrl: exports.config.chainId === 56 ? exports.config.rpc.mainnet : exports.config.rpc.testnet,
        fallbackRpc: exports.config.rpc.fallback,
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
    const validation = (0, exports.validateConfig)();
    if (!validation.valid) {
        console.warn('⚠️ Configuration Errors:', validation.errors);
    }
    else {
        console.log('✅ Configuration is valid');
    }
}
exports.default = exports.config;
