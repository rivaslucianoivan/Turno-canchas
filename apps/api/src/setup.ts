import { ValidationPipe, type INestApplication } from '@nestjs/common';

/** Configuración compartida por la aplicación real y las pruebas. */
export function configureApp(app: INestApplication): void {
  app.useGlobalPipes(
    new ValidationPipe({
      // Rechaza campos que no están en el DTO: nadie puede registrarse con "role": "admin".
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { exposeUnsetFields: false },
    }),
  );
  app.enableShutdownHooks();
}
