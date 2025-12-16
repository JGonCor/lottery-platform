/**
 * Contract Errors Utility
 * Maps contract/Web3 errors to user-friendly messages
 */

import logger from './logger';

export interface ErrorMapping {
  code?: string | number;
  message: string;
  userMessage: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  retryable: boolean;
  action?: string;
}

// Common error mappings
export const ERROR_MAPPINGS: ErrorMapping[] = [
  // User rejection
  {
    code: 4001,
    message: 'User rejected',
    userMessage: 'Transaction rejected by user',
    severity: 'low',
    retryable: true,
    action: 'Please approve the transaction in your wallet',
  },
  {
    code: 'ACTION_REJECTED',
    message: 'user rejected action',
    userMessage: 'Transaction cancelled',
    severity: 'low',
    retryable: true,
    action: 'Try again and approve the transaction',
  },
  
  // Network errors
  {
    code: -32002,
    message: 'Request already pending',
    userMessage: 'There is already a pending request in your wallet',
    severity: 'medium',
    retryable: true,
    action: 'Please check your wallet and complete the pending transaction',
  },
  {
    code: -32603,
    message: 'Internal JSON-RPC error',
    userMessage: 'Error connecting to the network',
    severity: 'medium',
    retryable: true,
    action: 'Check your internet connection and try again',
  },
  {
    code: 'NETWORK_ERROR',
    message: 'network error',
    userMessage: 'Network error',
    severity: 'medium',
    retryable: true,
    action: 'Check your connection and the BSC network',
  },
  
  // Insufficient funds
  {
    code: 'INSUFFICIENT_FUNDS',
    message: 'insufficient funds',
    userMessage: 'Insufficient funds',
    severity: 'high',
    retryable: false,
    action: 'Ensure you have enough USDT and BNB for gas',
  },
  
  // Gas errors
  {
    code: 'UNPREDICTABLE_GAS_LIMIT',
    message: 'cannot estimate gas',
    userMessage: 'Cannot estimate the required gas',
    severity: 'medium',
    retryable: true,
    action: 'The transaction could fail. Check the parameters and try again',
  },
  {
    message: 'gas required exceeds allowance',
    userMessage: 'Gas required exceeds the limit',
    severity: 'medium',
    retryable: true,
    action: 'Increase the gas limit or try with fewer tickets',
  },
  
  // Contract specific errors
  {
    message: 'execution reverted',
    userMessage: 'Transaction rejected by the contract',
    severity: 'high',
    retryable: false,
    action: 'Check that you meet all the requirements',
  },
  {
    message: 'Lottery not open',
    userMessage: 'The lottery is not currently open',
    severity: 'high',
    retryable: false,
    action: 'Wait for the next draw',
  },
  {
    message: 'Too many tickets',
    userMessage: 'You have exceeded the limit of tickets per purchase',
    severity: 'medium',
    retryable: false,
    action: 'Reduce the number of tickets',
  },
  {
    message: 'Outside range',
    userMessage: 'The selected numbers are outside the allowed range',
    severity: 'medium',
    retryable: false,
    action: 'Select valid numbers (1000000 - 1999999)',
  },
  {
    message: 'Not the owner',
    userMessage: 'You are not the owner of this ticket',
    severity: 'high',
    retryable: false,
    action: 'You can only claim your own tickets',
  },
  {
    message: 'Lottery not claimable',
    userMessage: 'The lottery is not available for claiming prizes yet',
    severity: 'medium',
    retryable: true,
    action: 'Wait for the lottery to end',
  },
  
  // Approval errors
  {
    message: 'ERC20: insufficient allowance',
    userMessage: 'You need to approve USDT first',
    severity: 'high',
    retryable: true,
    action: 'Approve the USDT spending before buying tickets',
  },
  {
    message: 'ERC20: transfer amount exceeds balance',
    userMessage: 'USDT balance insufficient',
    severity: 'high',
    retryable: false,
    action: 'You need more USDT to complete this purchase',
  },
  
  // Timeout errors
  {
    code: 'TIMEOUT',
    message: 'timeout',
    userMessage: 'The transaction took too long',
    severity: 'medium',
    retryable: true,
    action: 'The network is congested. Try again',
  },
  
  // Nonce errors
  {
    message: 'nonce too low',
    userMessage: 'Error synchronizing transactions',
    severity: 'medium',
    retryable: true,
    action: 'Wait a moment and try again',
  },
  {
    message: 'replacement transaction underpriced',
    userMessage: 'Replacement transaction underpriced',
    severity: 'medium',
    retryable: true,
    action: 'Increase the gas price and try again',
  },
];

/**
 * Get user-friendly error message from error object
 */
export const getUserFriendlyError = (error: any): string => {
  if (!error) return 'Unknown error';

  // Convert error to string for matching
  const errorString = typeof error === 'string' 
    ? error 
    : error.message || error.reason || JSON.stringify(error);
  
  const errorCode = error.code;

  logger.debug('Processing error:', { errorString, errorCode, error });

  // Try to match by code first
  if (errorCode) {
    const matchByCode = ERROR_MAPPINGS.find(
      (mapping) => mapping.code === errorCode
    );
    if (matchByCode) {
      return matchByCode.userMessage + (matchByCode.action ? ` - ${matchByCode.action}` : '');
    }
  }

  // Then try to match by message content
  const matchByMessage = ERROR_MAPPINGS.find((mapping) =>
    errorString.toLowerCase().includes(mapping.message.toLowerCase())
  );

  if (matchByMessage) {
    return matchByMessage.userMessage + (matchByMessage.action ? ` - ${matchByMessage.action}` : '');
  }

  // Default fallback
  return 'An unexpected error occurred. Please try again';
};

/**
 * Check if error is retryable
 */
export const isRetryableError = (error: any): boolean => {
  if (!error) return false;

  const errorString = typeof error === 'string'
    ? error
    : error.message || error.reason || '';
  
  const errorCode = error.code;

  // Check by code
  if (errorCode) {
    const matchByCode = ERROR_MAPPINGS.find(
      (mapping) => mapping.code === errorCode
    );
    if (matchByCode) return matchByCode.retryable;
  }

  // Check by message
  const matchByMessage = ERROR_MAPPINGS.find((mapping) =>
    errorString.toLowerCase().includes(mapping.message.toLowerCase())
  );

  if (matchByMessage) return matchByMessage.retryable;

  // Default: assume not retryable
  return false;
};

/**
 * Get error severity
 */
export const getErrorSeverity = (error: any): 'low' | 'medium' | 'high' | 'critical' => {
  if (!error) return 'medium';

  const errorString = typeof error === 'string'
    ? error
    : error.message || error.reason || '';
  
  const errorCode = error.code;

  // Check by code
  if (errorCode) {
    const matchByCode = ERROR_MAPPINGS.find(
      (mapping) => mapping.code === errorCode
    );
    if (matchByCode) return matchByCode.severity;
  }

  // Check by message
  const matchByMessage = ERROR_MAPPINGS.find((mapping) =>
    errorString.toLowerCase().includes(mapping.message.toLowerCase())
  );

  if (matchByMessage) return matchByMessage.severity;

  // Default: medium severity
  return 'medium';
};

/**
 * Log error with context
 */
export const logError = (error: any, context?: string): void => {
  const userMessage = getUserFriendlyError(error);
  const severity = getErrorSeverity(error);
  const retryable = isRetryableError(error);

  logger.error('Contract Error', {
    context,
    userMessage,
    severity,
    retryable,
    originalError: error.message || error,
    code: error.code,
  });
};

export default {
  getUserFriendlyError,
  isRetryableError,
  getErrorSeverity,
  logError,
};

