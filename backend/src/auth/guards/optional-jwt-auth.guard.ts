import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { AuthenticatedUser, JwtPayload } from '../types/authenticated-user';
import { extractBearerToken } from './extract-bearer-token';

interface RequestWithAuth {
  headers: { authorization?: string };
  user?: AuthenticatedUser;
}

/**
 * Attaches an AuthenticatedUser to the request when a valid Bearer token is
 * present, but NEVER rejects: a missing or invalid token simply leaves the
 * request anonymous. Used on otherwise-public routes that reveal more to the
 * authenticated owner (e.g. their own PRIVATE events).
 */
@Injectable()
export class OptionalJwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithAuth>();
    const token = extractBearerToken(request.headers.authorization);

    if (token) {
      try {
        const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
        request.user = { id: payload.sub, username: payload.username, email: payload.email };
      } catch {
        // Invalid token on an optional route is ignored; the request stays anonymous.
      }
    }

    return true;
  }
}
