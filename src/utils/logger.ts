import winston from 'winston';
import fs from 'fs';
import path from 'path';

// Ensure logs directory exists to avoid ENOENT for file transport
const logDir = path.resolve('logs');
try {
  fs.mkdirSync(logDir, { recursive: true });
} catch {}

export const logger = winston.createLogger({
  level: 'info',
  transports: [
    new winston.transports.File({ filename: path.join(logDir, 'scraper.log') }),
    new winston.transports.Console()
  ],
});
