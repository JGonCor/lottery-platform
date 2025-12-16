"use strict";
/**
 * Ethers.js Utility
 * Provider configuration and utilities
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ethers = exports.providerManager = exports.switchNetwork = exports.isCorrectNetwork = exports.estimateGas = exports.waitForTransaction = exports.getBalance = exports.getGasPrice = exports.getBlockNumber = exports.parseUnits = exports.formatUnits = exports.parseEther = exports.formatEther = exports.shortenAddress = exports.formatAddress = exports.isValidAddress = exports.getSigner = exports.getBrowserProvider = exports.getProvider = exports.getRpcUrl = void 0;
const ethers_1 = require("ethers");
Object.defineProperty(exports, "ethers", { enumerable: true, get: function () { return ethers_1.ethers; } });
const environment_1 = require("../config/environment");
const logger_1 = __importDefault(require("./logger"));
/**
 * Get RPC URL for current network
 */
const getRpcUrl = () => {
    const networkConfig = (0, environment_1.getCurrentNetwork)();
    return environment_1.config.chainId === 56 ? environment_1.config.rpc.mainnet : environment_1.config.rpc.testnet;
};
exports.getRpcUrl = getRpcUrl;
/**
 * Create a JSON-RPC provider (read-only)
 */
const getProvider = () => {
    const primary = (0, exports.getRpcUrl)();
    // Asegurar que el fallback sea de la misma red (testnet o mainnet)
    let fallback = environment_1.config.rpc.fallback || primary;
    // Si estamos en testnet, asegurar que el fallback también sea testnet
    if (environment_1.config.chainId === 97 && fallback.includes('mainnet')) {
        fallback = environment_1.config.rpc.testnet; // Usar testnet como fallback
    }
    // Si estamos en mainnet, asegurar que el fallback también sea mainnet
    if (environment_1.config.chainId === 56 && fallback.includes('testnet')) {
        fallback = environment_1.config.rpc.mainnet; // Usar mainnet como fallback
    }
    logger_1.default.debug('Creating fallback provider', { primary, fallback, chainId: environment_1.config.chainId });
    try {
        const network = { chainId: environment_1.config.chainId, name: (0, environment_1.getCurrentNetwork)().name };
        const providers = [
            new ethers_1.JsonRpcProvider(primary, network),
            ...(fallback && fallback !== primary ? [new ethers_1.JsonRpcProvider(fallback, network)] : []),
        ];
        // Use quorum 1 to accept first successful response
        const fp = new ethers_1.ethers.FallbackProvider(providers, 1);
        return fp;
    }
    catch (error) {
        logger_1.default.error('Failed to create fallback provider', error);
        // As a last resort, return single provider (may still work)
        return new ethers_1.JsonRpcProvider(primary, {
            chainId: environment_1.config.chainId,
            name: (0, environment_1.getCurrentNetwork)().name,
        });
    }
};
exports.getProvider = getProvider;
/**
 * Get browser provider from window.ethereum (for signing transactions)
 */
const getBrowserProvider = async () => {
    if (typeof window === 'undefined' || !window.ethereum) {
        logger_1.default.warn('No ethereum provider found in window');
        return null;
    }
    try {
        const provider = new ethers_1.BrowserProvider(window.ethereum);
        logger_1.default.debug('Browser provider created');
        return provider;
    }
    catch (error) {
        logger_1.default.error('Failed to create browser provider', error);
        return null;
    }
};
exports.getBrowserProvider = getBrowserProvider;
/**
 * Get signer from browser provider
 */
const getSigner = async () => {
    const provider = await (0, exports.getBrowserProvider)();
    if (!provider)
        return null;
    try {
        const signer = await provider.getSigner();
        const address = await signer.getAddress();
        logger_1.default.debug('Signer obtained', { address });
        return signer;
    }
    catch (error) {
        logger_1.default.error('Failed to get signer', error);
        return null;
    }
};
exports.getSigner = getSigner;
/**
 * Validate Ethereum address
 */
const isValidAddress = (address) => {
    try {
        return ethers_1.ethers.isAddress(address);
    }
    catch {
        return false;
    }
};
exports.isValidAddress = isValidAddress;
/**
 * Format Ethereum address (checksummed)
 */
const formatAddress = (address) => {
    try {
        return ethers_1.ethers.getAddress(address);
    }
    catch {
        return address;
    }
};
exports.formatAddress = formatAddress;
/**
 * Shorten address for display
 */
const shortenAddress = (address, chars = 4) => {
    if (!(0, exports.isValidAddress)(address))
        return address;
    return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
};
exports.shortenAddress = shortenAddress;
/**
 * Format Wei to Ether
 */
const formatEther = (wei) => {
    try {
        return ethers_1.ethers.formatEther(wei);
    }
    catch (error) {
        logger_1.default.error('Failed to format ether', { wei, error });
        return '0';
    }
};
exports.formatEther = formatEther;
/**
 * Format Ether to Wei
 */
const parseEther = (ether) => {
    try {
        return ethers_1.ethers.parseEther(ether);
    }
    catch (error) {
        logger_1.default.error('Failed to parse ether', { ether, error });
        return BigInt(0);
    }
};
exports.parseEther = parseEther;
/**
 * Format units (for tokens with custom decimals)
 */
const formatUnits = (value, decimals = 18) => {
    try {
        return ethers_1.ethers.formatUnits(value, decimals);
    }
    catch (error) {
        logger_1.default.error('Failed to format units', { value, decimals, error });
        return '0';
    }
};
exports.formatUnits = formatUnits;
/**
 * Parse units (for tokens with custom decimals)
 */
const parseUnits = (value, decimals = 18) => {
    try {
        return ethers_1.ethers.parseUnits(value, decimals);
    }
    catch (error) {
        logger_1.default.error('Failed to parse units', { value, decimals, error });
        return BigInt(0);
    }
};
exports.parseUnits = parseUnits;
/**
 * Get current block number
 */
const getBlockNumber = async () => {
    try {
        const provider = (0, exports.getProvider)();
        const blockNumber = await provider.getBlockNumber();
        logger_1.default.debug('Current block number', { blockNumber });
        return blockNumber;
    }
    catch (error) {
        logger_1.default.error('Failed to get block number', error);
        return 0;
    }
};
exports.getBlockNumber = getBlockNumber;
/**
 * Get current gas price
 */
const getGasPrice = async () => {
    try {
        const provider = (0, exports.getProvider)();
        const feeData = await provider.getFeeData();
        const gasPrice = feeData.gasPrice || BigInt(0);
        logger_1.default.debug('Current gas price', { gasPrice: gasPrice.toString() });
        return gasPrice;
    }
    catch (error) {
        logger_1.default.error('Failed to get gas price', error);
        return BigInt(0);
    }
};
exports.getGasPrice = getGasPrice;
/**
 * Get balance of an address
 */
const getBalance = async (address) => {
    if (!(0, exports.isValidAddress)(address)) {
        logger_1.default.warn('Invalid address for balance check', { address });
        return '0';
    }
    try {
        const provider = (0, exports.getProvider)();
        const balance = await provider.getBalance(address);
        return (0, exports.formatEther)(balance);
    }
    catch (error) {
        logger_1.default.error('Failed to get balance', { address, error });
        return '0';
    }
};
exports.getBalance = getBalance;
/**
 * Wait for transaction receipt
 */
const waitForTransaction = async (txHash, confirmations = 1) => {
    try {
        const provider = (0, exports.getProvider)();
        logger_1.default.debug('Waiting for transaction', { txHash, confirmations });
        const receipt = await provider.waitForTransaction(txHash, confirmations);
        if (receipt) {
            logger_1.default.info('Transaction confirmed', {
                txHash,
                blockNumber: receipt.blockNumber,
                status: receipt.status,
            });
        }
        return receipt;
    }
    catch (error) {
        logger_1.default.error('Failed to wait for transaction', { txHash, error });
        return null;
    }
};
exports.waitForTransaction = waitForTransaction;
/**
 * Estimate gas for transaction
 */
const estimateGas = async (contract, method, args) => {
    try {
        const gasEstimate = await contract[method].estimateGas(...args);
        logger_1.default.debug('Gas estimated', { method, gasEstimate: gasEstimate.toString() });
        // Add 20% buffer
        return (gasEstimate * BigInt(120)) / BigInt(100);
    }
    catch (error) {
        logger_1.default.error('Failed to estimate gas', { method, args, error });
        throw error;
    }
};
exports.estimateGas = estimateGas;
/**
 * Check if network is correct
 */
const isCorrectNetwork = async (provider) => {
    try {
        const network = await provider.getNetwork();
        const currentChainId = Number(network.chainId);
        const isCorrect = currentChainId === environment_1.config.chainId;
        logger_1.default.debug('Network check', {
            currentChainId,
            expectedChainId: environment_1.config.chainId,
            isCorrect,
        });
        return isCorrect;
    }
    catch (error) {
        logger_1.default.error('Failed to check network', error);
        return false;
    }
};
exports.isCorrectNetwork = isCorrectNetwork;
/**
 * Switch to correct network
 * 🔒 SECURITY: Respects environment isolation
 */
const switchNetwork = async () => {
    // 🔒 SECURITY: Block network switching in production
    if ((0, environment_1.isProduction)()) {
        logger_1.default.warn('Network switching is disabled in production environment');
        return false;
    }
    // 🔒 SECURITY: Validate that target network is allowed
    if (!(0, environment_1.isAllowedNetwork)(environment_1.config.chainId)) {
        logger_1.default.error('Target network is not allowed in current environment', {
            chainId: environment_1.config.chainId,
            environment: environment_1.config.environment
        });
        return false;
    }
    if (typeof window === 'undefined' || !window.ethereum) {
        logger_1.default.error('No ethereum provider available');
        return false;
    }
    const networkConfig = (0, environment_1.getCurrentNetwork)();
    const chainIdHex = `0x${environment_1.config.chainId.toString(16)}`;
    try {
        await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: chainIdHex }],
        });
        logger_1.default.info('Network switched successfully', { chainId: environment_1.config.chainId });
        return true;
    }
    catch (switchError) {
        // This error code indicates that the chain has not been added to MetaMask
        if (switchError.code === 4902) {
            try {
                await window.ethereum.request({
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
                logger_1.default.info('Network added and switched successfully', { chainId: environment_1.config.chainId });
                return true;
            }
            catch (addError) {
                logger_1.default.error('Failed to add network', addError);
                return false;
            }
        }
        logger_1.default.error('Failed to switch network', switchError);
        return false;
    }
};
exports.switchNetwork = switchNetwork;
/**
 * Provider Manager
 * Maneja instancias de provider de forma centralizada
 */
class ProviderManager {
    constructor() {
        this.browserProvider = null;
        this.jsonRpcProvider = null;
    }
    /**
     * Get or create JSON-RPC provider
     */
    getProvider() {
        if (!this.jsonRpcProvider) {
            this.jsonRpcProvider = (0, exports.getProvider)();
        }
        return this.jsonRpcProvider;
    }
    /**
     * Get or create browser provider
     */
    getBrowserProvider() {
        if (typeof window === 'undefined' || !window.ethereum) {
            return null;
        }
        if (!this.browserProvider) {
            try {
                this.browserProvider = new ethers_1.BrowserProvider(window.ethereum);
            }
            catch (error) {
                logger_1.default.error('Failed to create browser provider', error);
                return null;
            }
        }
        return this.browserProvider;
    }
    /**
     * Get signer from browser provider
     */
    async getSigner() {
        const provider = this.getBrowserProvider();
        if (!provider)
            return null;
        try {
            return await provider.getSigner();
        }
        catch (error) {
            logger_1.default.error('Failed to get signer', error);
            return null;
        }
    }
    /**
     * Validate network
     */
    async validateNetwork() {
        const provider = this.getBrowserProvider();
        if (!provider) {
            return { isCorrect: false };
        }
        try {
            const network = await provider.getNetwork();
            const currentChainId = Number(network.chainId);
            const isCorrect = currentChainId === environment_1.config.chainId;
            return { isCorrect, currentChainId };
        }
        catch (error) {
            logger_1.default.error('Failed to validate network', error);
            return { isCorrect: false };
        }
    }
    /**
     * Switch network
     */
    async switchNetwork() {
        return await (0, exports.switchNetwork)();
    }
    /**
     * Reset providers (útil para reconexión)
     */
    reset() {
        this.browserProvider = null;
        this.jsonRpcProvider = null;
        logger_1.default.debug('Provider manager reset');
    }
}
// Export provider manager singleton
exports.providerManager = new ProviderManager();
exports.default = {
    getProvider: exports.getProvider,
    getBrowserProvider: exports.getBrowserProvider,
    getSigner: exports.getSigner,
    isValidAddress: exports.isValidAddress,
    formatAddress: exports.formatAddress,
    shortenAddress: exports.shortenAddress,
    formatEther: exports.formatEther,
    parseEther: exports.parseEther,
    formatUnits: exports.formatUnits,
    parseUnits: exports.parseUnits,
    getBlockNumber: exports.getBlockNumber,
    getGasPrice: exports.getGasPrice,
    getBalance: exports.getBalance,
    waitForTransaction: exports.waitForTransaction,
    estimateGas: exports.estimateGas,
    isCorrectNetwork: exports.isCorrectNetwork,
    switchNetwork: exports.switchNetwork,
    providerManager: exports.providerManager,
    ethers: ethers_1.ethers,
};
