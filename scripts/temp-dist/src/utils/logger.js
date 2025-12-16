"use strict";
/**
 * Logger Utility
 * Centralized logging system with levels and formatting
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.LogLevel = void 0;
const environment_1 = require("../config/environment");
var LogLevel;
(function (LogLevel) {
    LogLevel["ERROR"] = "ERROR";
    LogLevel["WARN"] = "WARN";
    LogLevel["INFO"] = "INFO";
    LogLevel["DEBUG"] = "DEBUG";
})(LogLevel || (exports.LogLevel = LogLevel = {}));
class Logger {
    constructor() {
        this.logs = [];
        this.maxLogs = 100;
        this.enabled = (0, environment_1.isDevelopment)() || environment_1.config.features.errorTracking;
    }
    formatMessage(level, message, data) {
        const timestamp = new Date().toISOString();
        const emoji = this.getEmoji(level);
        let formatted = `${emoji} [${timestamp}] [${level}] ${message}`;
        if (data) {
            formatted += `\n${JSON.stringify(data, null, 2)}`;
        }
        return formatted;
    }
    getEmoji(level) {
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
    addToHistory(entry) {
        this.logs.push(entry);
        if (this.logs.length > this.maxLogs) {
            this.logs.shift();
        }
    }
    error(message, data, context) {
        const entry = {
            level: LogLevel.ERROR,
            message,
            timestamp: new Date(),
            data,
            context,
        };
        this.addToHistory(entry);
        if (this.enabled) {
            console.error(this.formatMessage(LogLevel.ERROR, message, data));
        }
    }
    warn(message, data, context) {
        const entry = {
            level: LogLevel.WARN,
            message,
            timestamp: new Date(),
            data,
            context,
        };
        this.addToHistory(entry);
        if (this.enabled && (0, environment_1.isDevelopment)()) {
            console.warn(this.formatMessage(LogLevel.WARN, message, data));
        }
    }
    info(message, data, context) {
        const entry = {
            level: LogLevel.INFO,
            message,
            timestamp: new Date(),
            data,
            context,
        };
        this.addToHistory(entry);
        if (this.enabled && (0, environment_1.isDevelopment)()) {
            console.log(this.formatMessage(LogLevel.INFO, message, data));
        }
    }
    debug(message, data, context) {
        const entry = {
            level: LogLevel.DEBUG,
            message,
            timestamp: new Date(),
            data,
            context,
        };
        this.addToHistory(entry);
        if (this.enabled && (0, environment_1.isDevelopment)()) {
            console.debug(this.formatMessage(LogLevel.DEBUG, message, data));
        }
    }
    getLogs() {
        return [...this.logs];
    }
    getLogsByLevel(level) {
        return this.logs.filter((log) => log.level === level);
    }
    clearLogs() {
        this.logs = [];
    }
    exportLogs() {
        return JSON.stringify(this.logs, null, 2);
    }
}
// Create singleton instance
const logger = new Logger();
exports.default = logger;
