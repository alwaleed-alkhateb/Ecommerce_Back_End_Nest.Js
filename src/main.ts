import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common/pipes/validation.pipe';
import compression from 'compression';
import helmet from 'helmet';
import { requestLogger } from './common/request-logger';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Express 5 only parses flat query strings by default. The product list relies on
  // bracket syntax such as ?price[gte]=100, which needs the extended (qs) parser.
  app.set('query parser', 'extended');

  // Behind a load balancer / Nginx every request arrives from the proxy's IP.
  // Telling Express how many proxies to trust makes req.ip the real client IP,
  // which the sign-in rate limit depends on. Set TRUST_PROXY=1 (number of
  // proxies in front of the app) ONLY when you really run behind one: if the
  // app is directly on the internet, a client could fake X-Forwarded-For and
  // skip the rate limit.
  const trustProxy = Number(process.env.TRUST_PROXY);
  if (Number.isInteger(trustProxy) && trustProxy > 0) {
    app.set('trust proxy', trustProxy);
  }

  // Log how long every request takes.
  app.use(requestLogger);
  // Security headers (X-Content-Type-Options, Strict-Transport-Security, ...).
  app.use(helmet());
  // gzip the responses: a big JSON product list becomes ~5-10x smaller.
  app.use(compression());

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
  );
  // Allow the React frontend (Vite dev server) to call the API from the browser
  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(',') ?? [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
    ],
  });

  // On SIGTERM/SIGINT (a deploy, docker stop, Ctrl+C) stop accepting new
  // requests, let the running ones finish, close the MongoDB connection, exit.
  app.enableShutdownHooks();

  // The port comes from the environment so several instances can run side by
  // side (PORT=8001, PORT=8002, ...). 8000 stays the default.
  await app.listen(process.env.PORT ?? 8000);
}
void bootstrap();
