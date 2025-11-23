import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Get config service
  const config = app.get(ConfigService);

  // CORS configuration
  app.enableCors({
    origin: config.get('FRONTEND_URL') || 'http://localhost:3000',
    credentials: true,
  });

  // Global prefix
  const apiPrefix = config.get('API_PREFIX') || 'api';
  app.setGlobalPrefix(apiPrefix);

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Start server
  const port = config.get('PORT') || 4000;
  await app.listen(port);

  console.log(`
    🚀 Bridjet Backend Server is running!
    
    📍 API URL: http://localhost:${port}/${apiPrefix}
    🔐 Auth: http://localhost:${port}/${apiPrefix}/auth
    🌐 OAuth: http://localhost:${port}/${apiPrefix}/oauth
    💼 Wallet: http://localhost:${port}/${apiPrefix}/wallet
    
    Environment: ${process.env.NODE_ENV || 'development'}
  `);
}

bootstrap();
