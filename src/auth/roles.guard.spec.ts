import 'reflect-metadata';
import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { ROLES_KEY } from './roles.decorator';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());

  function contextFor(role?: Role): ExecutionContext {
    const handler = () => undefined;
    Reflect.defineMetadata(ROLES_KEY, [Role.LIBRARIAN], handler);

    return {
      getHandler: () => handler,
      getClass: () => class TestController {},
      switchToHttp: () => ({
        getRequest: () => (role ? { user: { role } } : {}),
      }),
    } as ExecutionContext;
  }

  it('denies access when a librarian role is required but the request is anonymous', () => {
    expect(guard.canActivate(contextFor())).toBe(false);
  });

  it('denies a patron access to a librarian-only route', () => {
    expect(guard.canActivate(contextFor(Role.PATRON))).toBe(false);
  });

  it('allows a librarian to access a librarian-only route', () => {
    expect(guard.canActivate(contextFor(Role.LIBRARIAN))).toBe(true);
  });
});
