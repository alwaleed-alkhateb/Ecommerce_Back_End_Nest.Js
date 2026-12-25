import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const logger = new Logger('HTTP');
const SLOW_MS = 500;

// One log line per request: method, path, status and duration. A middleware
// (not an interceptor) so that 401, 404 and 429 responses are measured too.
export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const start = process.hrtime.bigint();
  // Path only: the query string may hold what a user typed.
  const path = req.originalUrl.split('?')[0];

  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    const line = `${req.method} ${path} ${res.statusCode} ${ms.toFixed(1)}ms`;
    if (ms >= SLOW_MS) logger.warn(`SLOW ${line}`);
    else logger.log(line);
  });
  next();
}
