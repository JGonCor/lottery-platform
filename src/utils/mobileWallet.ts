/**
 * Mobile Wallet Detection and Deep Linking
 * Utilities for detecting and connecting to mobile wallets
 */

import { config } from '../config/environment';
import logger from './logger';

export interface MobileWallet {
  name: string;
  id: string;
  icon: string;
  deepLink: string;
  downloadUrl: string;
  isInstalled?: boolean;
}

/**
 * Detect if running on mobile device
 */
export const isMobile = (): boolean => {
  if (typeof window === 'undefined') return false;
  
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  ) || window.innerWidth < 768;
};

/**
 * Detect if running on iOS
 */
export const isIOS = (): boolean => {
  if (typeof window === 'undefined') return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
};

/**
 * Detect if running on Android
 */
export const isAndroid = (): boolean => {
  if (typeof window === 'undefined') return false;
  return /Android/.test(navigator.userAgent);
};

/**
 * Check if MetaMask Mobile is installed
 */
export const isMetaMaskMobileInstalled = (): boolean => {
  if (typeof window === 'undefined') return false;
  
  // Check for MetaMask in browser (desktop extension)
  if (window.ethereum && (window.ethereum as any).isMetaMask) {
    return true;
  }
  
  // Check for MetaMask mobile app via user agent
  const userAgent = navigator.userAgent.toLowerCase();
  if (userAgent.includes('metamask')) {
    return true;
  }
  
  // Check for MetaMask mobile deep link support
  // MetaMask mobile injects ethereum provider
  if (window.ethereum && typeof (window.ethereum as any).request === 'function') {
    // Additional check: try to detect MetaMask mobile
    try {
      const provider = window.ethereum as any;
      // MetaMask mobile often has specific properties
      if (provider.isMetaMask || provider._metamask) {
        return true;
      }
    } catch (e) {
      // Ignore errors
    }
  }
  
  return false;
};

/**
 * Check if Trust Wallet is installed
 */
export const isTrustWalletInstalled = (): boolean => {
  if (typeof window === 'undefined') return false;
  
  // Check for Trust Wallet provider
  if (window.ethereum) {
    const provider = window.ethereum as any;
    if (provider.isTrust) {
      return true;
    }
    // Trust Wallet sometimes uses different detection
    if (provider.isTrustWallet) {
      return true;
    }
  }
  
  return false;
};

/**
 * Check if Binance Wallet is installed
 */
export const isBinanceWalletInstalled = (): boolean => {
  if (typeof window === 'undefined') return false;
  
  // Check for Binance Wallet provider
  if (window.ethereum) {
    const provider = window.ethereum as any;
    if (provider.isBinance) {
      return true;
    }
    // Binance Wallet sometimes uses different detection
    if (provider.isBinanceWallet) {
      return true;
    }
    // Check for Binance Chain Wallet
    if ((window as any).BinanceChain) {
      return true;
    }
  }
  
  // Check for Binance Chain Wallet extension
  if ((window as any).BinanceChain) {
    return true;
  }
  
  return false;
};

/**
 * Check if WalletConnect is available
 */
export const isWalletConnectAvailable = (): boolean => {
  // WalletConnect is always available as it's a protocol, not a browser extension
  // But we can check if there's a WalletConnect provider injected
  if (typeof window === 'undefined') return false;
  
  // Check if WalletConnect provider is injected
  if ((window as any).walletConnect) {
    return true;
  }
  
  // WalletConnect can be used even if not detected, so we return true
  return true;
};

/**
 * Check if any wallet is installed
 */
export const hasAnyWalletInstalled = (): boolean => {
  return isMetaMaskMobileInstalled() || isTrustWalletInstalled();
};

/**
 * Get available wallets for desktop
 */
export const getAvailableDesktopWallets = (): MobileWallet[] => {
  const wallets: MobileWallet[] = [];
  const chainId = config.chainId;
  
  const metamaskInstalled = isMetaMaskMobileInstalled();
  const trustInstalled = isTrustWalletInstalled();
  const binanceInstalled = isBinanceWalletInstalled();
  const walletConnectAvailable = isWalletConnectAvailable();
  
  // MetaMask
  wallets.push({
    name: 'MetaMask',
    id: 'metamask',
    icon: '🦊',
    deepLink: '',
    downloadUrl: 'https://metamask.io/download/',
    isInstalled: metamaskInstalled,
  });
  
  // Binance Wallet
  wallets.push({
    name: 'Binance Wallet',
    id: 'binance',
    icon: '🟡',
    deepLink: '',
    downloadUrl: 'https://www.binance.org/en/binance-wallet',
    isInstalled: binanceInstalled,
  });
  
  // Trust Wallet
  wallets.push({
    name: 'Trust Wallet',
    id: 'trust',
    icon: '🔷',
    deepLink: '',
    downloadUrl: 'https://trustwallet.com/browser-extension',
    isInstalled: trustInstalled,
  });
  
  // WalletConnect (always available)
  if (walletConnectAvailable) {
    wallets.push({
      name: 'WalletConnect',
      id: 'walletconnect',
      icon: '🔗',
      deepLink: '',
      downloadUrl: 'https://walletconnect.com/',
      isInstalled: false, // WalletConnect is a protocol, not an extension
    });
  }
  
  // Sort: installed wallets first
  return wallets.sort((a, b) => {
    if (a.isInstalled && !b.isInstalled) return -1;
    if (!a.isInstalled && b.isInstalled) return 1;
    return 0;
  });
};

/**
 * Get available mobile wallets
 * Shows installed wallets first, then download options if none installed
 */
export const getAvailableMobileWallets = (): MobileWallet[] => {
  const wallets: MobileWallet[] = [];
  const chainId = config.chainId;
  
  const metamaskInstalled = isMetaMaskMobileInstalled();
  const trustInstalled = isTrustWalletInstalled();
  const hasAnyInstalled = metamaskInstalled || trustInstalled;
  
  // Always show MetaMask (installed or download option)
  wallets.push({
    name: 'MetaMask',
    id: 'metamask',
    icon: '🦊',
    deepLink: `https://metamask.app.link/dapp/${window.location.host}${window.location.pathname}?chainId=${chainId}`,
    downloadUrl: isIOS() 
      ? 'https://apps.apple.com/app/metamask/id1438144202'
      : 'https://play.google.com/store/apps/details?id=io.metamask',
    isInstalled: metamaskInstalled,
  });
  
  // Always show Trust Wallet (installed or download option)
  wallets.push({
    name: 'Trust Wallet',
    id: 'trust',
    icon: '🔷',
    deepLink: `https://link.trustwallet.com/open_url?coin_id=20000714&url=${encodeURIComponent(window.location.href)}`,
    downloadUrl: isIOS()
      ? 'https://apps.apple.com/app/trust-crypto-bitcoin-wallet/id1288339409'
      : 'https://play.google.com/store/apps/details?id=com.wallet.crypto.trustapp',
    isInstalled: trustInstalled,
  });
  
  // Only show WalletConnect if no wallets are installed
  if (!hasAnyInstalled) {
    wallets.push({
      name: 'WalletConnect',
      id: 'walletconnect',
      icon: '🔗',
      deepLink: `https://walletconnect.org/`,
      downloadUrl: 'https://walletconnect.org/',
      isInstalled: false,
    });
  }
  
  // Sort: installed wallets first
  return wallets.sort((a, b) => {
    if (a.isInstalled && !b.isInstalled) return -1;
    if (!a.isInstalled && b.isInstalled) return 1;
    return 0;
  });
};

/**
 * Open wallet deep link
 */
export const openWalletDeepLink = (wallet: MobileWallet): void => {
  try {
    logger.info('Opening wallet deep link', { wallet: wallet.name });
    
    // Try to open deep link
    const link = document.createElement('a');
    link.href = wallet.deepLink;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Fallback: open download page after delay
    setTimeout(() => {
      if (document.hasFocus()) {
        // Still on page, open download
        window.open(wallet.downloadUrl, '_blank', 'noopener,noreferrer');
      }
    }, 2000);
  } catch (error) {
    logger.error('Failed to open wallet deep link', error);
    // Fallback to download page
    window.open(wallet.downloadUrl, '_blank', 'noopener,noreferrer');
  }
};

/**
 * Connect to mobile wallet
 */
export const connectMobileWallet = async (walletId: string): Promise<void> => {
  const wallets = getAvailableMobileWallets();
  const wallet = wallets.find(w => w.id === walletId);
  
  if (!wallet) {
    throw new Error(`Wallet ${walletId} not found`);
  }
  
  if (isMobile()) {
    // On mobile, try deep link
    if (wallet.isInstalled) {
      openWalletDeepLink(wallet);
    } else {
      // Not installed, open download page
      window.open(wallet.downloadUrl, '_blank', 'noopener,noreferrer');
    }
  } else {
    // On desktop, use standard connection
    if (typeof window !== 'undefined' && window.ethereum) {
      await (window.ethereum as any).request({
        method: 'eth_requestAccounts',
      });
    } else {
      throw new Error('No wallet provider found');
    }
  }
};

export default {
  isMobile,
  isIOS,
  isAndroid,
  isMetaMaskMobileInstalled,
  isTrustWalletInstalled,
  getAvailableMobileWallets,
  openWalletDeepLink,
  connectMobileWallet,
};

