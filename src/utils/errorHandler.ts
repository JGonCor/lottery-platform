/**
 * Error Handler - Production-Safe Error Management
 * Centralized error handling with different behaviors for development vs production
 */

import { isDevelopment, isProduction } from '../config/environment';
import logger from './logger';

export interface ErrorDetails {
    message: string;
    code?: string | number;
    data?: any;
    stack?: string;
}

/**
 * Handle errors with environment-appropriate messaging
 * @param error - The error object
 * @param context - Optional context description
 * @returns User-friendly error message
 */
export const handleError = (error: any, context?: string): string => {
    // Extract error details
    const errorDetails: ErrorDetails = {
        message: error?.message || error?.toString() || 'Unknown error',
        code: error?.code,
        data: error?.data,
        stack: error?.stack
    };

    // Log complete error details (respecting environment)
    if (isDevelopment()) {
        logger.error(context || 'Error occurred', errorDetails);
        // In development, return detailed message
        return errorDetails.message;
    }

    // Production: Log minimal details, return generic message
    logger.error(context || 'Error occurred', {
        message: errorDetails.message,
        code: errorDetails.code
    });

    // Return generic user-friendly message
    return getGenericErrorMessage(errorDetails.code);
};

/**
 * Get user-friendly error message based on error code
 */
const getGenericErrorMessage = (code?: string | number): string => {
    // Map common error codes to user-friendly messages
    const errorMessages: Record<string, string> = {
        'NETWORK_ERROR': 'Network connection error. Please check your internet and try again.',
        'TIMEOUT': 'Request timed out. Please try again.',
        'INSUFFICIENT_FUNDS': 'Insufficient funds in your wallet.',
        'USER_REJECTED': 'Transaction was rejected.',
        'CALL_EXCEPTION': 'Transaction failed. Please try again.',
        'UNPREDICTABLE_GAS_LIMIT': 'Unable to estimate gas. Please check your transaction.',
        '4001': 'You rejected the request.',
        '4100': 'Unauthorized. Please connect your wallet.',
        '4200': 'Method not supported.',
        '4900': 'Wallet is disconnected.',
        '-32700': 'Invalid request format.',
        '-32600': 'Invalid request.',
        '-32601': 'Method not found.',
        '-32602': 'Invalid parameters.',
        '-32603': 'Internal error.',
    };

    if (code && errorMessages[code.toString()]) {
        return errorMessages[code.toString()];
    }

    // Default generic message
    return 'An error occurred. Please try again later.';
};

/**
 * Handle contract errors specifically
 */
export const handleContractError = (error: any, contractMethod?: string): string => {
    const context = contractMethod
        ? `Contract call failed: ${contractMethod}`
        : 'Contract call failed';

    // Check for specific contract reverts
    if (error?.reason) {
        if (isDevelopment()) {
            return `Contract Error: ${error.reason}`;
        }
        // In production, map known contract errors to user-friendly messages
        return mapContractError(error.reason);
    }

    return handleError(error, context);
};

/**
 * Map contract revert reasons to user-friendly messages
 */
const mapContractError = (reason: string): string => {
    const contractErrorMap: Record<string, string> = {
        'Not time to start lottery': 'Cannot start lottery yet. Please wait for the current round to complete.',
        'Not enough USDT': 'Insufficient USDT balance.',
        'Lottery not open': 'Lottery is not currently accepting tickets.',
        'Invalid ticket numbers': 'Invalid ticket numbers. Please check your selection.',
        'Exceeds max tickets': 'Ticket purchase exceeds maximum allowed.',
        'Nothing to claim': 'No prizes available to claim.',
        'Already claimed': 'Prize has already been claimed.',
        'Not owner': 'You are not authorized to perform this action.',
        'Not operator': 'Only the operator can perform this action.',
    };

    // Check for partial matches
    for (const [key, message] of Object.entries(contractErrorMap)) {
        if (reason.toLowerCase().includes(key.toLowerCase())) {
            return message;
        }
    }

    // Default contract error message
    return 'Transaction failed. Please check the details and try again.';
};

/**
 * Handle Web3/Wallet errors
 */
export const handleWalletError = (error: any): string => {
    // User rejected
    if (error?.code === 4001 || error?.code === 'ACTION_REJECTED') {
        return 'You rejected the transaction.';
    }

    // Network mismatch
    if (error?.code === 'NETWORK_ERROR' || error?.message?.includes('network')) {
        if (isDevelopment()) {
            return `Network error: ${error.message}`;
        }
        return 'Wrong network. Please switch to BSC Mainnet.';
    }

    // Insufficient funds
    if (error?.code === 'INSUFFICIENT_FUNDS' || error?.message?.includes('insufficient funds')) {
        return 'Insufficient BNB for gas fees.';
    }

    // Fallback to general handler
    return handleError(error, 'Wallet operation failed');
};

/**
 * Safe async operation wrapper
 * Catches errors and returns a result object
 */
export const safeAsync = async <T>(
    operation: () => Promise<T>,
    context?: string
): Promise<{ data?: T; error?: string }> => {
    try {
        const data = await operation();
        return { data };
    } catch (error) {
        const errorMessage = handleError(error, context);
        return { error: errorMessage };
    }
};

/**
 * Validate and sanitize error for logging
 * Prevents logging of sensitive information
 */
export const sanitizeErrorForLogging = (error: any): any => {
    if (!error) return null;

    // Create safe error object
    const safeError: any = {
        message: error?.message || 'Unknown error',
        code: error?.code,
        name: error?.name
    };

    // In development, include stack trace
    if (isDevelopment() && error?.stack) {
        safeError.stack = error.stack;
    }

    // Never log certain sensitive fields
    const sensitiveFields = ['privateKey', 'mnemonic', 'seed', 'password', 'secret'];

    // Remove sensitive data if present
    for (const field of sensitiveFields) {
        if (error[field]) {
            delete error[field];
        }
    }

    return safeError;
};

export default {
    handleError,
    handleContractError,
    handleWalletError,
    safeAsync,
    sanitizeErrorForLogging
};
