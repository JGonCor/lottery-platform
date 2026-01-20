import {
  TICKET_DIGITS,
  TICKET_MIN,
  TICKET_MAX,
  calculateMatchingDigits,
  displayToStored,
  getBracketFromMatches,
  isValidDigitsArray,
  isValidTicketNumber,
  storedToDisplay,
} from './ticketNumbers';

describe('ticketNumbers utils', () => {
  test('validates ticket ranges', () => {
    expect(isValidTicketNumber(TICKET_MIN)).toBe(true);
    expect(isValidTicketNumber(TICKET_MAX)).toBe(true);
    expect(isValidTicketNumber(TICKET_MIN - 1)).toBe(false);
    expect(isValidTicketNumber(TICKET_MAX + 1)).toBe(false);
  });

  test('displayToStored/storedToDisplay round-trip example', () => {
    const displayDigits = [9, 1, 3, 6, 6, 2];
    expect(isValidDigitsArray(displayDigits)).toBe(true);

    const stored = displayToStored(displayDigits);
    expect(stored).toBe(1266319);

    const back = storedToDisplay(stored!);
    expect(back).toEqual(displayDigits);
  });

  test('displayToStored/storedToDisplay round-trip for random digits', () => {
    for (let i = 0; i < 50; i++) {
      const displayDigits = Array.from({ length: TICKET_DIGITS }, () => Math.floor(Math.random() * 10));
      const stored = displayToStored(displayDigits);
      expect(stored).not.toBeNull();

      const back = storedToDisplay(stored!);
      expect(back).toEqual(displayDigits);
    }
  });

  test('matching digits uses the same modulo logic as the contract (via stored numbers)', () => {
    // User-visible winning digits: 2-3-4-5-6-7  => stored 1765432
    const winningStored = displayToStored([2, 3, 4, 5, 6, 7])!;
    // User-visible ticket digits: 2-3-4-5-0-0   => stored 1005432
    const ticketStored = displayToStored([2, 3, 4, 5, 0, 0])!;

    const matches = calculateMatchingDigits(ticketStored, winningStored);
    expect(matches).toBe(4);
    expect(getBracketFromMatches(matches)).toBe(3);
  });

  test('discount formula equivalence (Solidity vs frontend math)', () => {
    const price = 5n * 10n ** 18n; // 5 USDT (18 decimals)
    const discountDivisor = 300n;

    // Contract formula (one division at the end):
    // total = price * n * (d + 1 - n) / d
    const contractTotal = (n: bigint) => (price * n * (discountDivisor + 1n - n)) / discountDivisor;

    // Common but subtly different "split division" formula:
    // total = base - floor(price*n*(n-1)/d)
    // This can differ from the contract by 1 wei due to rounding.
    const splitDivisionTotal = (n: bigint) => {
      const base = price * n;
      const discount = (price * n * (n - 1n)) / discountDivisor;
      return base - discount;
    };

    // For n=2 the split formula is known to differ by 1 wei with 18 decimals and d=300.
    expect(splitDivisionTotal(2n) - contractTotal(2n)).toBe(1n);

    // In general: splitDivisionTotal is always >= contractTotal and differs by at most 1 wei.
    const samples = [1n, 2n, 3n, 5n, 10n, 20n, 50n, 100n];
    for (const n of samples) {
      const delta = splitDivisionTotal(n) - contractTotal(n);
      expect(delta === 0n || delta === 1n).toBe(true);
    }
  });
});


