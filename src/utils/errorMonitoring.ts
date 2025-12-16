/**
 * Error Monitoring Utility
 * Captures and reports errors
 */

import { config } from '../config/environment';
import logger from './logger';

export interface ErrorContext {
  component?: string;
  action?: string;
  user?: string;
  [key: string]: any;
}

export interface ErrorReport {
  error: Error;
  context?: ErrorContext;
  severity: 'low' | 'medium' | 'high' | 'critical';
  timestamp: number;
  sessionId: string;
}

class ErrorMonitoring {
  private errors: ErrorReport[] = [];
  private enabled: boolean;
  private sessionId: string;
  private maxErrors = 50;

  constructor() {
    this.enabled = config.features.errorTracking;
    this.sessionId = this.generateSessionId();
    
    if (this.enabled) {
      this.initializeErrorHandlers();
      logger.info('Error monitoring initialized');
    }
  }

  private generateSessionId(): string {
    return `error_session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private initializeErrorHandlers(): void {
    // Global error handler
    if (typeof window !== 'undefined') {
      window.addEventListener('error', (event) => {
        this.captureError(
          new Error(event.message),
          {
            component: 'window',
            action: 'global_error',
            filename: event.filename,
            lineno: event.lineno,
            colno: event.colno,
          },
          { severity: 'high' }
        );
      });

      // Unhandled promise rejections
      window.addEventListener('unhandledrejection', (event) => {
        this.captureError(
          event.reason instanceof Error ? event.reason : new Error(String(event.reason)),
          {
            component: 'window',
            action: 'unhandled_rejection',
          },
          { severity: 'high' }
        );
      });
    }
  }

  /**
   * Capture an error
   */
  captureError(
    error: Error,
    context?: ErrorContext,
    options?: { severity?: 'low' | 'medium' | 'high' | 'critical'; tags?: Record<string, string> }
  ): void {
    if (!this.enabled) {
      // Still log to console in development
      logger.error('Error captured', { error: error.message, context });
      return;
    }

    const report: ErrorReport = {
      error,
      context: {
        ...context,
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
        url: typeof window !== 'undefined' ? window.location.href : 'unknown',
      },
      severity: options?.severity || 'medium',
      timestamp: Date.now(),
      sessionId: this.sessionId,
    };

    this.errors.push(report);
    
    // Keep only last N errors
    if (this.errors.length > this.maxErrors) {
      this.errors.shift();
    }

    logger.error('Error captured', {
      message: error.message,
      stack: error.stack,
      context: report.context,
      severity: report.severity,
    });

    // Send to external service if configured
    this.sendToExternalService(report);
  }

  /**
   * Add breadcrumb for context
   */
  addBreadcrumb(
    message: string,
    category: string = 'general',
    level: 'debug' | 'info' | 'warning' | 'error' = 'info',
    data?: Record<string, any>
  ): void {
    if (!this.enabled) return;

    logger.debug(`Breadcrumb: [${category}] ${message}`, data);
    
    // In a real implementation, you'd store these for context
    // when an error occurs
  }

  /**
   * Send error to external monitoring service
   */
  private async sendToExternalService(report: ErrorReport): Promise<void> {
    try {
      // Send to Sentry if configured
      if (config.analytics?.sentryDsn) {
        // Sentry integration would go here
        logger.debug('Would send to Sentry', { error: report.error.message });
      }

      // Send to custom endpoint if configured
      if (config.analytics?.customEndpoint) {
        await fetch(config.analytics.customEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: report.error.message,
            stack: report.error.stack,
            context: report.context,
            severity: report.severity,
            timestamp: report.timestamp,
          }),
        }).catch((err) => {
          logger.warn('Failed to send error to custom endpoint', err);
        });
      }
    } catch (error) {
      logger.warn('Failed to send error to external service', error);
    }
  }

  /**
   * Get all captured errors
   */
  getErrors(): ErrorReport[] {
    return [...this.errors];
  }

  /**
   * Get errors by severity
   */
  getErrorsBySeverity(severity: 'low' | 'medium' | 'high' | 'critical'): ErrorReport[] {
    return this.errors.filter((report) => report.severity === severity);
  }

  /**
   * Clear all errors
   */
  clearErrors(): void {
    this.errors = [];
  }

  /**
   * Export errors for debugging
   */
  exportErrors(): string {
    return JSON.stringify(
      this.errors.map((report) => ({
        message: report.error.message,
        stack: report.error.stack,
        context: report.context,
        severity: report.severity,
        timestamp: new Date(report.timestamp).toISOString(),
      })),
      null,
      2
    );
  }
}

// Create singleton instance
const errorMonitoringInstance = new ErrorMonitoring();

// Export convenience functions
export const captureError = (
  error: Error,
  context?: ErrorContext,
  options?: { severity?: 'low' | 'medium' | 'high' | 'critical' }
) => errorMonitoringInstance.captureError(error, context, options);

export const addBreadcrumb = (
  message: string,
  category?: string,
  level?: 'debug' | 'info' | 'warning' | 'error',
  data?: Record<string, any>
) => errorMonitoringInstance.addBreadcrumb(message, category, level, data);

// Export as both default and named export
export const errorMonitoring = errorMonitoringInstance;
export default errorMonitoringInstance;

