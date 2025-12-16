/**
 * Logger Utility
 * Centralized logging system with levels and formatting
 * 
 * Log levels are controlled by:
 * - REACT_APP_DEBUG=true enables DEBUG logs (very verbose)
 * - Development mode enables INFO/WARN logs
 * - ERROR logs are always shown
 */

import { config, isDevelopment } from '../config/environment';

export enum LogLevel {
  ERROR = 'ERROR',
  WARN = 'WARN',
  INFO = 'INFO',
  DEBUG = 'DEBUG',
}

interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: Date;
  data?: any;
  context?: string;
}

// Check if verbose debugging is enabled
const isDebugEnabled = (): boolean => {
  if (typeof process !== 'undefined' && process.env) {
    return process.env.REACT_APP_DEBUG === 'true';
  }
  return false;
};

class Logger {
  private logs: LogEntry[] = [];
  private maxLogs = 100;
  private debugMode: boolean;

  constructor() {
    this.debugMode = isDebugEnabled();
  }

  private formatMessage(level: LogLevel, message: string, data?: any): string {
    const timestamp = new Date().toISOString();
    const emoji = this.getEmoji(level);
    let formatted = `${emoji} [${timestamp}] [${level}] ${message}`;

    if (data) {
      formatted += `\n${JSON.stringify(data, null, 2)}`;
    }

    return formatted;
  }

  private getEmoji(level: LogLevel): string {
    switch (level) {
      case LogLevel.ERROR:
        return '❌';
      case LogLevel.WARN:
        return '⚠️';
      case LogLevel.INFO:
        return 'ℹ️';
      case LogLevel.DEBUG:
        return '🔍';
      default:
        return '📝';
    }
  }

  private addToHistory(entry: LogEntry): void {
    this.logs.push(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }
  }

  error(message: string, data?: any, context?: string): void {
    const entry: LogEntry = {
      level: LogLevel.ERROR,
      message,
      timestamp: new Date(),
      data,
      context,
    };

    this.addToHistory(entry);

    // ERROR logs are always shown
    console.error(this.formatMessage(LogLevel.ERROR, message, data));
  }

  warn(message: string, data?: any, context?: string): void {
    const entry: LogEntry = {
      level: LogLevel.WARN,
      message,
      timestamp: new Date(),
      data,
      context,
    };

    this.addToHistory(entry);

    // WARN logs only in development
    if (isDevelopment()) {
      console.warn(this.formatMessage(LogLevel.WARN, message, data));
    }
  }

  info(message: string, data?: any, context?: string): void {
    const entry: LogEntry = {
      level: LogLevel.INFO,
      message,
      timestamp: new Date(),
      data,
      context,
    };

    this.addToHistory(entry);

    // INFO logs only in development with debug mode
    if (isDevelopment() && this.debugMode) {
      console.log(this.formatMessage(LogLevel.INFO, message, data));
    }
  }

  debug(message: string, data?: any, context?: string): void {
    const entry: LogEntry = {
      level: LogLevel.DEBUG,
      message,
      timestamp: new Date(),
      data,
      context,
    };

    this.addToHistory(entry);

    // DEBUG logs only when REACT_APP_DEBUG=true
    if (this.debugMode) {
      console.debug(this.formatMessage(LogLevel.DEBUG, message, data));
    }
  }

  getLogs(): LogEntry[] {
    return [...this.logs];
  }

  getLogsByLevel(level: LogLevel): LogEntry[] {
    return this.logs.filter((log) => log.level === level);
  }

  clearLogs(): void {
    this.logs = [];
  }

  exportLogs(): string {
    return JSON.stringify(this.logs, null, 2);
  }
}

// Create singleton instance
const logger = new Logger();

export default logger;

