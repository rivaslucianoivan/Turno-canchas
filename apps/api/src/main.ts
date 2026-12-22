import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import type { Env } from './config/env.js';
import { configureApp } from './setup.js';

const app = await NestFactory.create(AppModule);
configureApp(app);

const document = SwaggerModule.createDocument(
  app,
  new DocumentBuilder().setTitle('TurnoCancha - API').setVersion('0.1.0').addBearerAuth().build(),
);
SwaggerModule.setup('docs', app, document);

const config = app.get<ConfigService<Env, true>>(ConfigService);
await app.listen(config.get('PORT', { infer: true }));
