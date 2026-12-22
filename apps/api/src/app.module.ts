import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module.js';
import { BookingsModule } from './bookings/bookings.module.js';
import { validateEnv, type Env } from './config/env.js';
import { CourtsModule } from './courts/courts.module.js';
import { HealthController } from './health/health.controller.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, validate: validateEnv }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        type: 'postgres',
        url: config.get('DATABASE_URL', { infer: true }),
        autoLoadEntities: true,
        // Las tablas las crean las migraciones, nunca TypeORM por su cuenta.
        synchronize: false,
      }),
    }),
    AuthModule,
    CourtsModule,
    BookingsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
