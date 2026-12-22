import type { Request } from 'express';
import type { UserRole } from '../users/user.entity.js';

/** Contenido del token: quién es y qué rol tiene. */
export interface TokenPayload {
  sub: string;
  role: UserRole;
}

/** Usuario que hizo el pedido, según su token. */
export interface AuthUser {
  id: string;
  role: UserRole;
}

export type AuthenticatedRequest = Request & { user?: AuthUser };
