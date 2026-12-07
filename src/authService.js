import crypto from 'node:crypto';

export class AuthenticationError extends Error {
  constructor(message = 'Authentication required') {
    super(message);
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends Error {
  constructor(message = 'Forbidden: insufficient permissions') {
    super(message);
    this.name = 'AuthorizationError';
  }
}

/**
 * Checks whether a user object represents an active, authenticated user.
 * If a token is provided, verifies it against the user's sessionToken using constant-time comparison.
 * @param {object | null | undefined} user
 * @param {string} [token]
 * @returns {boolean}
 */
export function isAuthenticated(user, token) {
  if (!user || typeof user !== 'object') {
    return false;
  }
  if (typeof user.id !== 'string' || !user.id.trim()) {
    return false;
  }
  if (user.isActive === false) {
    return false;
  }

  if (token !== undefined) {
    if (typeof token !== 'string' || typeof user.sessionToken !== 'string') {
      return false;
    }
    const providedBuf = Buffer.from(token);
    const expectedBuf = Buffer.from(user.sessionToken);
    if (providedBuf.length !== expectedBuf.length) {
      return false;
    }
    return crypto.timingSafeEqual(providedBuf, expectedBuf);
  }

  return true;
}

/**
 * Ensures the user is authenticated, throwing AuthenticationError otherwise.
 * @param {object | null | undefined} user
 * @param {string} [token]
 */
export function requireAuth(user, token) {
  if (!isAuthenticated(user, token)) {
    throw new AuthenticationError('User is not authenticated or inactive');
  }
}

/**
 * Checks whether an authenticated user holds one of the allowed roles.
 * @param {object | null | undefined} user
 * @param {string | string[]} allowedRoles
 * @returns {boolean}
 */
export function hasRole(user, allowedRoles) {
  if (!isAuthenticated(user)) {
    return false;
  }
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  return roles.includes(user.role);
}

/**
 * Checks whether a user is an authenticated administrator.
 * @param {object | null | undefined} user
 * @returns {boolean}
 */
export function isAdmin(user) {
  return hasRole(user, 'admin');
}

/**
 * Enforces admin-only access for privileged operations.
 * @param {object | null | undefined} user
 */
export function requireAdmin(user) {
  if (!isAuthenticated(user)) {
    throw new AuthenticationError('Authentication required for admin action');
  }
  if (!isAdmin(user)) {
    throw new AuthorizationError('Admin privileges are required');
  }
}

/**
 * Checks whether the user owns the given resource (or is an admin).
 * @param {object | null | undefined} user
 * @param {object | null | undefined} resource
 * @returns {boolean}
 */
export function canAccessResource(user, resource) {
  if (!isAuthenticated(user) || !resource || typeof resource !== 'object') {
    return false;
  }
  if (isAdmin(user)) {
    return true;
  }
  return typeof resource.ownerId === 'string' && resource.ownerId === user.id;
}

/**
 * Asserts resource ownership or admin access, throwing an explicit error otherwise.
 * @param {object | null | undefined} user
 * @param {object | null | undefined} resource
 */
export function requireResourceOwnership(user, resource) {
  requireAuth(user);
  if (!resource || typeof resource !== 'object') {
    throw new TypeError('Resource must be a valid object');
  }
  if (!canAccessResource(user, resource)) {
    throw new AuthorizationError('You do not have permission to access this resource');
  }
}
