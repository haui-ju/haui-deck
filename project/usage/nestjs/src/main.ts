import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { apiReference } from '@scalar/nestjs-api-reference';
import { Module } from '@nestjs/common';
import { MeController } from './me/me.controller';
import { SessionsService } from './me/sessions.service';
import { ProductsController } from './products/products.controller';

const APP_PORTS = [5194, 5193, 5196, 5198, 5199, 5291];

@Module({ controllers: [ProductsController, MeController], providers: [SessionsService] })
class AppModule {}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: APP_PORTS.map((port) => `http://localhost:${port}`), allowedHeaders: ['content-type', 'x-session', 'x-request-id', 'authorization'] });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  const config = new DocumentBuilder().setTitle('Catálogo').setDescription('API de pruebas de haui-deck').setVersion('1.0').build();
  const document = SwaggerModule.createDocument(app, config);
  app.getHttpAdapter().get('/openapi.json', (_req: unknown, res: { json: (body: unknown) => void }) => res.json(document));
  app.use('/docs', apiReference({ content: document }));
  const port = Number(process.env.PORT ?? 5197);
  await app.listen(port);
  console.log(`Catálogo en http://localhost:${port}  ·  docs: /docs  ·  spec: /openapi.json`);
}

void bootstrap();
