import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isAuthenticated,
  requireAuth,
  hasRole,
  isAdmin,
  requireAdmin,
  canAccessResource,
  requireResourceOwnership,
  AuthenticationError,
  AuthorizationError
} from '../src/authService.js';

describe('authService', () => {
  const regularUser = {
    id: 'usr_1',
    role: 'user',
    isActive: true,
    sessionToken: 'tok_local_demo_user_1'
  };

  const adminUser = {
    id: 'usr_2',
    role: 'admin',
    isActive: true,
    sessionToken: 'tok_local_demo_admin_2'
  };

  const inactiveUser = {
    id: 'usr_3',
    role: 'admin',
    isActive: false,
    sessionToken: 'tok_local_demo_inactive_3'
  };

  it('validates active user authentication and session tokens', () => {
    assert.equal(isAuthenticated(regularUser), true);
    assert.equal(isAuthenticated(regularUser, 'tok_local_demo_user_1'), true);
    assert.equal(isAuthenticated(regularUser, 'wrong-token'), false);
    assert.equal(isAuthenticated(inactiveUser), false);
    assert.equal(isAuthenticated(null), false);
    assert.throws(() => requireAuth(null), AuthenticationError);
  });

  it('checks user roles accurately', () => {
    assert.equal(hasRole(regularUser, 'user'), true);
    assert.equal(hasRole(regularUser, ['admin', 'moderator']), false);
    assert.equal(hasRole(adminUser, ['admin', 'user']), true);
    assert.equal(hasRole(null, 'admin'), false);
  });

  it('enforces admin-only access and rejects null/undefined users [EXPECTED FAIL: Bug 1]', () => {
    assert.equal(isAdmin(adminUser), true);
    assert.equal(isAdmin(regularUser), false);
    assert.equal(isAdmin(null), false);
    assert.equal(isAdmin(undefined), false);

    assert.doesNotThrow(() => requireAdmin(adminUser));
    assert.throws(() => requireAdmin(regularUser), AuthorizationError);
    assert.throws(() => requireAdmin(null), AuthenticationError);
    assert.throws(() => requireAdmin(undefined), AuthenticationError);
  });

  it('rejects null user in requireAdmin even when checking privileges [EXPECTED FAIL: Bug 1]', () => {
    assert.throws(() => requireAdmin(null), AuthenticationError);
    assert.equal(isAdmin(null), false);
  });

  it('validates resource ownership for owners and admins', () => {
    const resource = { id: 'res_1', ownerId: 'usr_1' };

    assert.equal(canAccessResource(regularUser, resource), true);
    assert.equal(canAccessResource(adminUser, resource), true);
    assert.equal(canAccessResource({ id: 'usr_99', role: 'user', isActive: true }, resource), false);
    assert.equal(canAccessResource(regularUser, null), false);

    assert.doesNotThrow(() => requireResourceOwnership(regularUser, resource));
    assert.throws(
      () => requireResourceOwnership({ id: 'usr_99', role: 'user', isActive: true }, resource),
      AuthorizationError
    );
  });

  it('rejects non-admin roles from accessing admin-only checks', () => {
    assert.equal(hasRole(regularUser, 'admin'), false);
    assert.throws(() => requireAdmin(regularUser), AuthorizationError);
  });
});
