import { pinoLogger } from '../configs/pino.config';

function reportAppEvent(message: string): void {
  pinoLogger.info(message);
}

function reportAppError(message: string, error?: unknown): void {
  if (error) {
    pinoLogger.error(error, message);
  } else {
    pinoLogger.error(message);
  }
}

export { reportAppEvent, reportAppError };
