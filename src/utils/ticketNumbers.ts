/**
 * Ticket Numbers Utility
 * 
 * Centralizes all ticket number conversion logic between display format and stored format.
 * 
 * IMPORTANT: The contract stores numbers in REVERSED format.
 * - User sees: [9, 1, 3, 6, 6, 2] (display order, left to right)
 * - Contract stores: 1266319 (1 + reversed digits)
 * - Contract's % 10 gives: 9 (first digit user sees)
 * 
 * This matches PancakeSwap lottery implementation.
 */

import logger from './logger';

// Constants
export const TICKET_MIN = 1000000;
export const TICKET_MAX = 1999999;
export const TICKET_DIGITS = 6;

/**
 * Validates if a ticket number is in the correct range
 * @param ticketNumber - Full ticket number (1000000-1999999)
 */
export const isValidTicketNumber = (ticketNumber: number): boolean => {
    return (
        Number.isFinite(ticketNumber) &&
        ticketNumber >= TICKET_MIN &&
        ticketNumber <= TICKET_MAX
    );
};

/**
 * Validates if an array of digits is valid for a ticket
 * @param digits - Array of 6 digits (0-9)
 */
export const isValidDigitsArray = (digits: number[]): boolean => {
    if (!Array.isArray(digits) || digits.length !== TICKET_DIGITS) {
        return false;
    }
    return digits.every(d => Number.isFinite(d) && d >= 0 && d <= 9);
};

/**
 * Converts display digits (what user sees) to stored format (what contract stores)
 * 
 * @param displayDigits - Array of 6 digits in display order (left to right as user sees)
 * @returns Stored ticket number (1xxxxxx format) or null if invalid
 * 
 * @example
 * displayToStored([9, 1, 3, 6, 6, 2]) → 1266319
 * // User sees 9-1-3-6-6-2, contract stores 1266319
 * // So contract % 10 = 9 (matches first digit user sees)
 */
export const displayToStored = (displayDigits: number[]): number | null => {
    if (!isValidDigitsArray(displayDigits)) {
        logger.warn('Invalid display digits', { displayDigits });
        return null;
    }

    // Reverse the digits for storage
    const reversedDigits = [...displayDigits].reverse();
    const storedNumber = parseInt(`1${reversedDigits.join('')}`, 10);

    if (!isValidTicketNumber(storedNumber)) {
        logger.warn('Resulting stored number is invalid', { displayDigits, storedNumber });
        return null;
    }

    return storedNumber;
};

/**
 * Converts stored format (from contract) to display digits (what user sees)
 * 
 * @param storedNumber - Ticket number in stored format (1xxxxxx)
 * @returns Array of 6 digits in display order or null if invalid
 * 
 * @example
 * storedToDisplay(1266319) → [9, 1, 3, 6, 6, 2]
 */
export const storedToDisplay = (storedNumber: number): number[] | null => {
    if (!isValidTicketNumber(storedNumber)) {
        logger.warn('Invalid stored number', { storedNumber });
        return null;
    }

    // Remove the leading '1' and pad to 6 digits
    const coreNumber = storedNumber % 1000000;
    const numStr = coreNumber.toString().padStart(TICKET_DIGITS, '0');
    const storedDigits = numStr.split('').map(d => parseInt(d, 10));

    // Reverse to get display order
    const displayDigits = [...storedDigits].reverse();

    if (!isValidDigitsArray(displayDigits)) {
        logger.warn('Resulting display digits are invalid', { storedNumber, displayDigits });
        return null;
    }

    return displayDigits;
};

/**
 * Parses a winning number from contract and returns display digits
 * 
 * @param finalNumber - The finalNumber from contract (1xxxxxx format)
 * @returns Array of 6 digits in display order, or zeros if invalid
 */
export const parseWinningNumber = (finalNumber: number | bigint | string): number[] => {
    const num = Number(finalNumber);

    if (!isValidTicketNumber(num)) {
        logger.warn('Invalid finalNumber', { finalNumber, parsed: num });
        return [0, 0, 0, 0, 0, 0];
    }

    const result = storedToDisplay(num);
    return result || [0, 0, 0, 0, 0, 0];
};

/**
 * Calculates how many digits match between a ticket and winning number
 * Uses modulo comparison like the contract does
 * 
 * @param ticketNumber - Stored ticket number (1xxxxxx)
 * @param winningNumber - Stored winning number (1xxxxxx) 
 * @returns Number of matching digits (0-6)
 * 
 * @example
 * // If winning is 1234567 and ticket is 1234500
 * // Last 2 digits match: 67 vs 00 - no match for bracket 0
 * // Actually we compare from the "end" which is the "start" visually
 */
export const calculateMatchingDigits = (
    ticketNumber: number,
    winningNumber: number
): number => {
    if (!isValidTicketNumber(ticketNumber) || !isValidTicketNumber(winningNumber)) {
        return 0;
    }

    let matchingDigits = 0;

    // Compare using modulo, starting from 1 digit up to 6 digits
    // This is how the contract calculates brackets
    for (let bracket = 0; bracket < TICKET_DIGITS; bracket++) {
        const divisor = Math.pow(10, bracket + 1);
        const winningLastDigits = winningNumber % divisor;
        const ticketLastDigits = ticketNumber % divisor;

        if (winningLastDigits === ticketLastDigits) {
            matchingDigits = bracket + 1;
        } else {
            break; // Stop at first non-match
        }
    }

    return matchingDigits;
};

/**
 * Determines the bracket (tier) for a number of matching digits
 * 
 * @param matchingDigits - Number of matching digits (1-6)
 * @returns Bracket number (0-5) or -1 if no match
 * 
 * Note: Bracket 0 = 1 match, Bracket 5 = 6 matches
 */
export const getBracketFromMatches = (matchingDigits: number): number => {
    if (matchingDigits < 1 || matchingDigits > 6) {
        return -1;
    }
    return matchingDigits - 1;
};

/**
 * Checks if a specific digit position matches between ticket and winning number
 * Used for UI highlighting
 * 
 * @param ticketDisplayDigits - Ticket digits in display order
 * @param winningDisplayDigits - Winning digits in display order
 * @param position - Position to check (0-5, left to right)
 * @param totalMatches - Total number of matches for this ticket
 * @returns true if this position should be highlighted as matching
 */
export const isMatchingPosition = (
    ticketDisplayDigits: number[],
    winningDisplayDigits: number[],
    position: number,
    totalMatches: number
): boolean => {
    // Only the first `totalMatches` positions are considered matching
    // because matching is from left to right in display order
    if (position >= totalMatches) {
        return false;
    }

    return ticketDisplayDigits[position] === winningDisplayDigits[position];
};

/**
 * Generates a random valid ticket number in stored format
 * 
 * @returns Random ticket number (1xxxxxx)
 */
export const generateRandomTicketNumber = (): number => {
    const digits: number[] = [];
    for (let i = 0; i < TICKET_DIGITS; i++) {
        digits.push(Math.floor(Math.random() * 10));
    }
    return displayToStored(digits) || TICKET_MIN; // Fallback to min if something goes wrong
};

/**
 * Converts multiple display digit arrays to stored numbers
 * 
 * @param ticketArrays - Array of display digit arrays
 * @returns Array of stored ticket numbers
 */
export const batchDisplayToStored = (ticketArrays: number[][]): number[] => {
    return ticketArrays
        .map(digits => displayToStored(digits))
        .filter((n): n is number => n !== null);
};

export default {
    // Validation
    isValidTicketNumber,
    isValidDigitsArray,

    // Conversion
    displayToStored,
    storedToDisplay,
    parseWinningNumber,
    batchDisplayToStored,

    // Matching
    calculateMatchingDigits,
    getBracketFromMatches,
    isMatchingPosition,

    // Utilities
    generateRandomTicketNumber,

    // Constants
    TICKET_MIN,
    TICKET_MAX,
    TICKET_DIGITS,
};
