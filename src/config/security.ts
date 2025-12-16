/**
 * Security Configuration
 * Centralized security settings and constants
 */

import { config } from './environment';

export interface SecurityConfig {
  rateLimits: {
    [key: string]: {
      maxRequests: number;
      windowMs: number;
      blockDurationMs?: number;
    };
  };
  validation: {
    addressPattern: RegExp;
    numberRange: { min: number; max: number };
    maxTicketsPerTransaction: number;
    minTicketPrice: number;
    maxTicketPrice: number;
  };
  contentSecurityPolicy: {
    defaultSrc: string[];
    scriptSrc: string[];
    styleSrc: string[];
    imgSrc: string[];
    connectSrc: string[];
    fontSrc: string[];
  };
  trustedContracts: string[];
  blockedAddresses: string[];
}

export const securityConfig: SecurityConfig = {
  // Rate limiting configuration
  rateLimits: {
    CONNECT_WALLET: {
      maxRequests: 5,
      windowMs: 60000, // 1 minute
      blockDurationMs: 300000, // 5 minutes
    },
    BUY_TICKETS: {
      maxRequests: 10,
      windowMs: 60000, // 1 minute
      blockDurationMs: 600000, // 10 minutes
    },
    CONTRACT_CALL: {
      maxRequests: 30,
      windowMs: 60000, // 1 minute
    },
    CREATE_REFERRAL: {
      maxRequests: 3,
      windowMs: 3600000, // 1 hour
    },
    GENERATE_NUMBERS: {
      maxRequests: 20,
      windowMs: 60000, // 1 minute
    },
    CLAIM_PRIZE: {
      maxRequests: 5,
      windowMs: 300000, // 5 minutes
    },
  },

  // Input validation rules
  validation: {
    // Ethereum address pattern
    addressPattern: /^0x[a-fA-F0-9]{40}$/,

    // Number range for lottery (1-49 typically)
    numberRange: {
      min: 1000000,
      max: 1999999,
    },

    // Transaction limits
    maxTicketsPerTransaction: 100,
    minTicketPrice: 1,
    maxTicketPrice: 1000,
  },

  // Content Security Policy
  contentSecurityPolicy: {
    defaultSrc: ["'self'"],
    scriptSrc: [
      "'self'",
      "'unsafe-inline'",
      "'unsafe-eval'",
      'https://vercel.live',
      'https://va.vercel-scripts.com',
    ],
    styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
    connectSrc: [
      "'self'",
      'https://*.binance.org',
      'https://*.bscscan.com',
      'https://bsc-dataseed.binance.org',
      'https://bsc-dataseed1.defibit.io',
      'https://bsc-dataseed1.ninicoin.io',
      'wss://*.binance.org',
      'https://vercel.live',
      'https://va.vercel-scripts.com',
    ],
    fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
  },

  // Trusted contract addresses (from environment config only)
  // SECURITY: No hardcoded addresses - all from environment variables
  trustedContracts: [
    config.contracts.lottery.toLowerCase(),
    config.contracts.usdt.toLowerCase(),
  ].filter(addr => addr && addr !== ''), // Filter out empty addresses

  // Blocked addresses (if any - for security)
  blockedAddresses: [
    '0x0000000000000000000000000000000000000000', // Zero address
    '0x000000000000000000000000000000000000dead', // Burn address
  ],
};

// User tier system for rate limiting
export enum UserTier {
  BRONZE = 'BRONZE',
  SILVER = 'SILVER',
  GOLD = 'GOLD',
  PLATINUM = 'PLATINUM',
}

export interface UserTierConfig {
  tier: UserTier;
  minTickets: number;
  rateLimitMultiplier: number;
  benefits: string[];
}

export const userTiers: Record<UserTier, UserTierConfig> = {
  [UserTier.BRONZE]: {
    tier: UserTier.BRONZE,
    minTickets: 0,
    rateLimitMultiplier: 1.0,
    benefits: ['Límites estándar'],
  },
  [UserTier.SILVER]: {
    tier: UserTier.SILVER,
    minTickets: 20,
    rateLimitMultiplier: 1.2,
    benefits: ['Límites +20%', 'Prioridad en sorteos'],
  },
  [UserTier.GOLD]: {
    tier: UserTier.GOLD,
    minTickets: 50,
    rateLimitMultiplier: 1.5,
    benefits: ['Límites +50%', 'Descuentos especiales', 'Soporte prioritario'],
  },
  [UserTier.PLATINUM]: {
    tier: UserTier.PLATINUM,
    minTickets: 100,
    rateLimitMultiplier: 2.0,
    benefits: ['Límites +100%', 'Máximos descuentos', 'VIP support', 'Early access'],
  },
};

// Get user tier based on ticket count
export const getUserTier = (ticketCount: number): UserTier => {
  if (ticketCount >= userTiers[UserTier.PLATINUM].minTickets) return UserTier.PLATINUM;
  if (ticketCount >= userTiers[UserTier.GOLD].minTickets) return UserTier.GOLD;
  if (ticketCount >= userTiers[UserTier.SILVER].minTickets) return UserTier.SILVER;
  return UserTier.BRONZE;
};

// Validate Ethereum address
export const isValidAddress = (address: string): boolean => {
  if (!address) return false;
  return securityConfig.validation.addressPattern.test(address);
};

// Check if address is trusted
export const isTrustedContract = (address: string): boolean => {
  if (!isValidAddress(address)) return false;
  return securityConfig.trustedContracts.includes(address.toLowerCase());
};

// Check if address is blocked
export const isBlockedAddress = (address: string): boolean => {
  if (!isValidAddress(address)) return true;
  return securityConfig.blockedAddresses.includes(address.toLowerCase());
};

// Sanitize string input (prevent XSS)
export const sanitizeString = (input: string): string => {
  if (typeof input !== 'string') return '';

  return input
    .replace(/[<>'"]/g, '') // Remove dangerous characters
    .trim()
    .slice(0, 1000); // Max length
};

// Validate lottery number
export const isValidLotteryNumber = (number: number): boolean => {
  const { min, max } = securityConfig.validation.numberRange;
  return Number.isInteger(number) && number >= min && number <= max;
};

// Validate ticket price
export const isValidTicketPrice = (price: number): boolean => {
  const { minTicketPrice, maxTicketPrice } = securityConfig.validation;
  return price >= minTicketPrice && price <= maxTicketPrice;
};

// Export default
export default securityConfig;

