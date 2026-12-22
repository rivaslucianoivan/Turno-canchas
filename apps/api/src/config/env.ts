import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { IsInt, IsUrl, Max, Min, MinLength, validateSync } from 'class-validator';

/** Variables de entorno que necesita la API. */
export class Env {
  @IsUrl({ protocols: ['postgres'], require_tld: false })
  DATABASE_URL: string;

  /** Con esta clave se firman los tokens: quien la tenga puede hacerse pasar por cualquiera. */
  @MinLength(32)
  JWT_SECRET: string;

  @IsUrl({ protocols: ['http', 'https'], require_tld: false })
  PRICING_URL: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;
}

/** Si falta una variable o es inválida, la API no arranca y dice cuál es. */
export function validateEnv(raw: Record<string, unknown>): Env {
  const env = plainToInstance(Env, raw, { enableImplicitConversion: true });
  const errors = validateSync(env);
  if (errors.length > 0) {
    // Solo nombres y reglas: nunca los valores, que pueden ser secretos.
    const details = errors.map((e) => Object.values(e.constraints ?? {}).join(', '));
    throw new Error(`Variables de entorno inválidas: ${details.join('; ')}`);
  }
  return env;
}
