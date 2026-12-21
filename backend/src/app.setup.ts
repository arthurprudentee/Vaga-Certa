import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Express } from 'express';
import type { Env } from './config/env.validation';

/**
 * Configuração comum da aplicação HTTP.
 * Usada pelo main.ts e pelos testes e2e, para que ambos se comportem igual.
 */
export function configurarApp(app: INestApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  // Quantos proxies (nginx...) há na frente da API: sem isso, o IP de todo mundo
  // seria o do proxy. Não aumente à toa: o que sobra pode ser forjado pelo cliente.
  const express = app.getHttpAdapter().getInstance() as Express;
  express.set('trust proxy', config.get('PROXIES_CONFIAVEIS', { infer: true }));

  app.setGlobalPrefix('api');
  app.enableCors({ origin: config.get('CORS_ORIGIN', { infer: true }) });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // remove campos que não estão no DTO
      forbidNonWhitelisted: true, // ...e rejeita a requisição se vierem
      transform: true, // converte o corpo para a classe do DTO
    }),
  );
}
