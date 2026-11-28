import { createParamDecorator, CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import type { UserRole } from '../entities/user.entity.js';

export const SESSION_COOKIE = 'ocme_session';

export interface SessionUser {
  sub: string;
  email: string;
  name: string;
  role: UserRole;
}

export const IS_PUBLIC = 'isPublic';
/** Skip authentication for this route */
export const Public = () => SetMetadata(IS_PUBLIC, true);

export const ROLES_KEY = 'roles';
/** Restrict a route or controller to these roles */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

/** Injects the authenticated user into a handler parameter */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): SessionUser => {
  return ctx.switchToHttp().getRequest<Request & { user: SessionUser }>().user;
});

/**
 * Global guard: every route requires a valid session cookie unless marked @Public().
 * Optional @Roles() narrows access further.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;

    const req = ctx.switchToHttp().getRequest<Request & { cookies?: Record<string, string>; user?: SessionUser }>();
    const token = req.cookies?.[SESSION_COOKIE];
    if (!token) throw new UnauthorizedException();

    let user: SessionUser;
    try {
      user = await this.jwt.verifyAsync<SessionUser>(token);
    } catch {
      throw new UnauthorizedException();
    }
    req.user = user;

    const roles = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES_KEY, targets);
    if (roles && !roles.includes(user.role)) throw new ForbiddenException('Insufficient role');
    return true;
  }
}
