import { StateCreator } from 'zustand';
import type { AppStore, Transaction, TransactionStatus, TransactionSlice as TransactionSliceInterface } from '../types';

// Re-export the interface from types
export type { TransactionSliceInterface as TransactionSlice };

export const createTransactionSlice: StateCreator<
  AppStore,
  [['zustand/devtools', never], ['zustand/persist', unknown]],
  [],
  TransactionSliceInterface
> = (set, get) => ({
  transactions: [],
  pendingTransactions: [],

  addTransaction: (transaction) => {
    const newTransaction: Transaction = {
      ...transaction,
      id: `tx-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
    };

    set(
      (state) => ({
        transactions: [newTransaction, ...state.transactions],
      }),
      false,
      'transactions/addTransaction'
    );

    // Add to pending if status is pending
    if (transaction.status === 'pending') {
      get().addPendingTransaction(transaction.hash);
    }
  },

  updateTransactionStatus: (hash, status, receipt) =>
    set(
      (state) => ({
        transactions: state.transactions.map((tx) =>
          tx.hash === hash
            ? {
                ...tx,
                status,
                receipt,
                updatedAt: Date.now(),
              }
            : tx
        ),
      }),
      false,
      'transactions/updateTransactionStatus'
    ),

  removeTransaction: (hash) =>
    set(
      (state) => ({
        transactions: state.transactions.filter((tx) => tx.hash !== hash),
      }),
      false,
      'transactions/removeTransaction'
    ),

  clearTransactions: () =>
    set(
      {
        transactions: [],
        pendingTransactions: [],
      },
      false,
      'transactions/clearTransactions'
    ),

  addPendingTransaction: (hash) =>
    set(
      (state) => ({
        pendingTransactions: state.pendingTransactions.includes(hash)
          ? state.pendingTransactions
          : [...state.pendingTransactions, hash],
      }),
      false,
      'transactions/addPendingTransaction'
    ),

  removePendingTransaction: (hash) =>
    set(
      (state) => ({
        pendingTransactions: state.pendingTransactions.filter((h) => h !== hash),
      }),
      false,
      'transactions/removePendingTransaction'
    ),

  // Getters
  getPendingTransactionCount: () => get().pendingTransactions.length,

  getTransactionByHash: (hash) =>
    get().transactions.find((tx) => tx.hash === hash),

  getTransactionsByType: (type) =>
    get().transactions.filter((tx) => tx.type === type),
});
