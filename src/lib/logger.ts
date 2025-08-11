/**
 * Production-grade logger service
 * Handles different log levels and environments
 */

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

export interface LogContext {
  userId?: string;
  sessionId?: string;
  requestId?: string;
  component?: string;
  action?: string;
  [key: string]: unknown;
}

class Logger {
  private readonly isDevelopment = process.env.NODE_ENV === 'development';
  private readonly minLogLevel = this.isDevelopment ? LogLevel.DEBUG : LogLevel.INFO;

  private formatMessage(level: LogLevel, message: string, context?: LogContext): string {
    const timestamp = new Date().toISOString();
    const levelName = LogLevel[level];
    const contextStr = context ? ` | Context: ${JSON.stringify(context)}` : '';
    return `[${timestamp}] [${levelName}] ${message}${contextStr}`;
  }

  private shouldLog(level: LogLevel): boolean {
    return level >= this.minLogLevel;
  }

  private log(level: LogLevel, message: string, context?: LogContext, error?: Error): void {
    if (!this.shouldLog(level)) return;

    const formattedMessage = this.formatMessage(level, message, context);

    switch (level) {
      case LogLevel.DEBUG:
        console.debug(formattedMessage, error);
        break;
      case LogLevel.INFO:
        console.info(formattedMessage, error);
        break;
      case LogLevel.WARN:
        console.warn(formattedMessage, error);
        break;
      case LogLevel.ERROR:
        console.error(formattedMessage, error);
        // In production, you would send this to an error tracking service
        // like Sentry, LogRocket, or your own logging service
        if (!this.isDevelopment && error) {
          this.reportError(error, context);
        }
        break;
    }
  }

  private reportError(error: Error, context?: LogContext): void {
    // Implementation for production error reporting
    // This is where you'd integrate with Sentry, LogRocket, etc.
    try {
      // Example: Send to error reporting service
      // errorReportingService.captureException(error, { extra: context });
    } catch (reportingError) {
      console.error('Failed to report error:', reportingError);
    }
  }

  debug(message: string, context?: LogContext): void {
    this.log(LogLevel.DEBUG, message, context);
  }

  info(message: string, context?: LogContext): void {
    this.log(LogLevel.INFO, message, context);
  }

  warn(message: string, context?: LogContext, error?: Error): void {
    this.log(LogLevel.WARN, message, context, error);
  }

  error(message: string, context?: LogContext, error?: Error): void {
    this.log(LogLevel.ERROR, message, context, error);
  }

  // Specialized auth logging methods
  authAttempt(action: string, email: string, success: boolean, error?: Error): void {
    const context: LogContext = {
      component: 'auth',
      action,
      email: email.replace(/(.{2}).*(@.*)/, '$1***$2'), // Partially mask email for privacy
      success,
    };

    if (success) {
      this.info(`Authentication ${action} successful`, context);
    } else {
      this.error(`Authentication ${action} failed`, context, error);
    }
  }

  networkRequest(method: string, url: string, statusCode?: number, error?: Error): void {
    const context: LogContext = {
      component: 'network',
      method,
      url,
      statusCode,
    };

    if (error || (statusCode && statusCode >= 400)) {
      this.error(`Network request failed: ${method} ${url}`, context, error);
    } else {
      this.debug(`Network request: ${method} ${url}`, context);
    }
  }
}

export const logger = new Logger();
