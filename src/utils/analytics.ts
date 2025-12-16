/**
 * Analytics Utility
 * Track events and user interactions
 */

import { config } from '../config/environment';
import logger from './logger';

export interface AnalyticsEvent {
  name: string;
  category?: string;
  label?: string;
  value?: number;
  data?: Record<string, any>;
  timestamp: number;
}

class Analytics {
  private events: AnalyticsEvent[] = [];
  private enabled: boolean;
  private sessionId: string;

  constructor() {
    this.enabled = config.features.analytics;
    this.sessionId = this.generateSessionId();
    
    if (this.enabled) {
      logger.info('Analytics initialized', { sessionId: this.sessionId });
    }
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Track a generic event
   */
  track(name: string, data?: Record<string, any>): void {
    if (!this.enabled) return;

    const event: AnalyticsEvent = {
      name,
      data: {
        ...data,
        sessionId: this.sessionId,
      },
      timestamp: Date.now(),
    };

    this.events.push(event);
    logger.debug(`📊 Analytics: ${name}`, data);

    // Send to Vercel Analytics if available
    if (typeof window !== 'undefined' && (window as any).va) {
      (window as any).va('track', name, data);
    }
  }

  /**
   * Track page view
   */
  trackPageView(page: string): void {
    this.track('page_view', { page });
  }

  /**
   * Track wallet connection
   */
  trackWalletConnect(address: string, walletType: string): void {
    this.track('wallet_connected', {
      address: address.slice(0, 6) + '...' + address.slice(-4),
      walletType,
    });
  }

  /**
   * Track wallet disconnection
   */
  trackWalletDisconnect(): void {
    this.track('wallet_disconnected');
  }

  /**
   * Track ticket purchase
   */
  trackTicketPurchase(ticketCount: number, totalAmount: string, discount?: number): void {
    this.track('ticket_purchase', {
      ticketCount,
      totalAmount,
      discount: discount || 0,
      currency: 'USDT',
    });
  }

  /**
   * Track prize claim
   */
  trackPrizeClaim(ticketId: string, prizeAmount: string): void {
    this.track('prize_claimed', {
      ticketId,
      prizeAmount,
      currency: 'USDT',
    });
  }

  /**
   * Track error
   */
  trackError(errorType: string, message: string, context?: Record<string, any>): void {
    this.track('error', {
      errorType,
      message,
      ...context,
    });
  }

  /**
   * Track transaction
   */
  trackTransaction(type: string, hash: string, status: 'pending' | 'success' | 'failed'): void {
    this.track('transaction', {
      type,
      hash,
      status,
    });
  }

  /**
   * Track contract call
   */
  async trackContractCall<T>(
    methodName: string,
    callback: () => Promise<T>
  ): Promise<T> {
    const startTime = Date.now();
    
    try {
      const result = await callback();
      const duration = Date.now() - startTime;
      
      this.track('contract_call', {
        method: methodName,
        duration,
        status: 'success',
      });
      
      return result;
    } catch (error: any) {
      const duration = Date.now() - startTime;
      
      this.track('contract_call', {
        method: methodName,
        duration,
        status: 'failed',
        error: error.message,
      });
      
      throw error;
    }
  }

  /**
   * Get all events
   */
  getEvents(): AnalyticsEvent[] {
    return [...this.events];
  }

  /**
   * Clear events
   */
  clearEvents(): void {
    this.events = [];
  }

  /**
   * Get session ID
   */
  getSessionId(): string {
    return this.sessionId;
  }
}

// Create singleton instance
const analytics = new Analytics();

// Export convenience functions
export const trackPageView = (page: string) => analytics.trackPageView(page);
export const trackWalletConnect = (address: string, walletType: string) => 
  analytics.trackWalletConnect(address, walletType);
export const trackWalletDisconnect = () => analytics.trackWalletDisconnect();
export const trackTicketPurchase = (ticketCount: number, totalAmount: string, discount?: number) =>
  analytics.trackTicketPurchase(ticketCount, totalAmount, discount);
export const trackPrizeClaim = (ticketId: string, prizeAmount: string) =>
  analytics.trackPrizeClaim(ticketId, prizeAmount);
export const trackError = (errorType: string, message: string, context?: Record<string, any>) =>
  analytics.trackError(errorType, message, context);
export const trackTransaction = (type: string, hash: string, status: 'pending' | 'success' | 'failed') =>
  analytics.trackTransaction(type, hash, status);
export const trackContractCall = <T>(methodName: string, callback: () => Promise<T>) =>
  analytics.trackContractCall(methodName, callback);
export const trackEvent = (name: string, data?: Record<string, any>) => 
  analytics.track(name, data);

export default analytics;

