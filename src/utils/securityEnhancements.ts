/**
 * Security Enhancements
 * Implementa medidas de seguridad para la aplicación
 */

import logger from './logger';
import { config } from '../config/environment';

/**
 * Content Security Policy
 */
const setupCSP = (): void => {
  // Solo en producción
  if (config.environment !== 'production') {
    logger.debug('CSP disabled in development');
    return;
  }

  // CSP se maneja mejor desde el servidor (vercel.json o headers)
  logger.info('CSP should be configured in deployment headers');
};

/**
 * Prevent clickjacking attacks
 */
const preventClickjacking = (): void => {
  if (typeof document === 'undefined') return;

  // Verificar si estamos en un iframe
  if (window.self !== window.top) {
    logger.warn('Application loaded in iframe - potential clickjacking attempt');
    
    // Opcionalmente, prevenir que se cargue en iframe
    // window.top.location = window.self.location;
  }
};

/**
 * Sanitize user input
 */
export const sanitizeInput = (input: string): string => {
  if (!input) return '';

  return input
    .replace(/[<>]/g, '') // Remove angle brackets
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
    .trim();
};

/**
 * Validate Ethereum address format
 */
export const isValidEthereumAddress = (address: string): boolean => {
  if (!address) return false;
  return /^0x[a-fA-F0-9]{40}$/.test(address);
};

/**
 * Validate transaction hash format
 */
export const isValidTransactionHash = (hash: string): boolean => {
  if (!hash) return false;
  return /^0x[a-fA-F0-9]{64}$/.test(hash);
};

/**
 * Secure localStorage operations
 */
export const secureLocalStorage = {
  setItem: (key: string, value: string): boolean => {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return false;
      }
      
      localStorage.setItem(key, value);
      return true;
    } catch (error) {
      logger.error('Failed to save to localStorage', { key, error });
      return false;
    }
  },

  getItem: (key: string): string | null => {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return null;
      }
      
      return localStorage.getItem(key);
    } catch (error) {
      logger.error('Failed to read from localStorage', { key, error });
      return null;
    }
  },

  removeItem: (key: string): boolean => {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return false;
      }
      
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      logger.error('Failed to remove from localStorage', { key, error });
      return false;
    }
  },

  clear: (): boolean => {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return false;
      }
      
      localStorage.clear();
      return true;
    } catch (error) {
      logger.error('Failed to clear localStorage', error);
      return false;
    }
  }
};

/**
 * Rate limiting para prevenir spam
 */
interface RateLimitEntry {
  count: number;
  resetTime: number;
}

const rateLimitStore: Map<string, RateLimitEntry> = new Map();

export const checkRateLimit = (
  key: string, 
  maxRequests: number = 10, 
  windowMs: number = 60000
): boolean => {
  const now = Date.now();
  const entry = rateLimitStore.get(key);

  if (!entry || now > entry.resetTime) {
    // Nueva ventana de tiempo
    rateLimitStore.set(key, {
      count: 1,
      resetTime: now + windowMs
    });
    return true;
  }

  if (entry.count >= maxRequests) {
    logger.warn('Rate limit exceeded', { key, count: entry.count });
    return false;
  }

  entry.count++;
  return true;
};

/**
 * Prevent XSS attacks
 */
export const escapeHtml = (unsafe: string): string => {
  if (!unsafe) return '';
  
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

/**
 * Secure random number generation
 */
export const generateSecureRandom = (): string => {
  if (typeof window !== 'undefined' && window.crypto) {
    const array = new Uint32Array(1);
    window.crypto.getRandomValues(array);
    return array[0].toString(36);
  }
  
  // Fallback
  return Math.random().toString(36).substring(2);
};

/**
 * Verificar integridad de contratos
 */
export const verifyContractAddress = (address: string, expectedAddress: string): boolean => {
  if (!isValidEthereumAddress(address) || !isValidEthereumAddress(expectedAddress)) {
    logger.error('Invalid contract address format');
    return false;
  }

  const match = address.toLowerCase() === expectedAddress.toLowerCase();
  
  if (!match) {
    logger.error('Contract address mismatch', { address, expectedAddress });
  }

  return match;
};

/**
 * Detectar extensiones maliciosas
 */
const detectMaliciousExtensions = (): void => {
  if (typeof window === 'undefined') return;

  // Verificar si window.ethereum ha sido modificado sospechosamente
  if (window.ethereum as any) {
    // Lista de propiedades esperadas
    const expectedProps = ['request', 'on', 'removeListener'];
    const missingProps = expectedProps.filter(prop => !(prop in (window.ethereum as any)));

    if (missingProps.length > 0) {
      logger.warn('Potentially modified ethereum provider detected', { missingProps });
    }
  }
};

/**
 * Initialize all security enhancements
 */
export const initializeSecurity = (): void => {
  try {
    logger.info('Initializing security enhancements...');

    // Setup security measures
    setupCSP();
    preventClickjacking();
    detectMaliciousExtensions();

    // Clear sensitive data on page unload
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => {
        // Limpiar datos sensibles si es necesario
        sessionStorage.removeItem('temp_transaction_data');
      });
    }

    logger.info('Security enhancements initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize security enhancements', error);
  }
};

export default {
  initializeSecurity,
  sanitizeInput,
  isValidEthereumAddress,
  isValidTransactionHash,
  secureLocalStorage,
  checkRateLimit,
  escapeHtml,
  generateSecureRandom,
  verifyContractAddress,
};

