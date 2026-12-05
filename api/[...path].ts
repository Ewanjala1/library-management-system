import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { Request, Response } from 'express';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { AppModule } from '../src/app.module';

let expressAppPromise: Promise<
  (request: Request, response: Response) => void
> | undefined;

async function getExpressApp() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  await app.init();
  return app.getHttpAdapter().getInstance() as (
    request: Request,
    response: Response,
  ) => void;
}

export default async function handler(
  request: IncomingMessage,
  response: ServerResponse,
) {
  expressAppPromise ??= getExpressApp();
  const expressApp = await expressAppPromise;
  request.url = (request.url ?? '/').replace(/^\/api(?=\/|$)/, '') || '/';

  return new Promise<void>((resolve, reject) => {
    response.once('finish', () => resolve());
    response.once('close', () => resolve());
    response.once('error', reject);
    expressApp(request as Request, response as Response);
  });
}
