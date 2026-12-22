import { createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common';
import type { UserRole } from '../users/user.entity.js';
import type { AuthenticatedRequest } from './auth-user.js';

export const IS_PUBLIC = 'isPublic';
export const ROLES = 'roles';

/** Permite usar una ruta sin iniciar sesión. Sin esto, toda ruta pide un token. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Limita una ruta a ciertos roles. */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES, roles);

/** Entrega al controlador el usuario que hizo el pedido. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().user,
);
