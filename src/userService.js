import crypto from 'node:crypto';

const VALID_ROLES = new Set(['user', 'admin']);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends Error {
  constructor(message) {
    super(message);
    this.name = 'NotFoundError';
  }
}

/**
 * Validates user input for creation or partial update.
 * @param {object} input
 * @param {{ partial?: boolean }} [options]
 */
export function validateUserInput(input, { partial = false } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new ValidationError('User input must be a non-null object');
  }

  if (!partial || 'name' in input) {
    if (typeof input.name !== 'string' || input.name.trim().length < 2) {
      throw new ValidationError('User name must be a string of at least 2 characters');
    }
  }

  if (!partial || 'email' in input) {
    if (typeof input.email !== 'string') {
      throw new ValidationError('Email must be a string');
    }
    const normalizedEmail = input.email.trim().toLowerCase();
    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      throw new ValidationError('A valid email address is required');
    }
  }

  if ('role' in input && input.role !== undefined) {
    if (!VALID_ROLES.has(input.role)) {
      throw new ValidationError(`Invalid role: ${input.role}`);
    }
  }

  if ('isActive' in input && input.isActive !== undefined) {
    if (typeof input.isActive !== 'boolean') {
      throw new ValidationError('isActive must be a boolean');
    }
  }
}

/**
 * Strips internal security-sensitive fields before returning user data.
 * @param {object | null} user
 * @returns {object | null}
 */
export function sanitizeUser(user) {
  if (!user) {
    return null;
  }
  const { passwordHash, sessionToken, ...publicUser } = user;
  return { ...publicUser };
}

/**
 * Creates an isolated in-memory User Service instance.
 */
export function createUserService() {
  const users = new Map();
  let nextId = 1;

  function findByEmail(email) {
    const normalized = email.trim().toLowerCase();
    for (const user of users.values()) {
      if (user.email === normalized) {
        return user;
      }
    }
    return null;
  }

  /**
   * Creates a new user record after validating input and checking email uniqueness.
   * @param {object} input
   */
  function createUser(input) {
    validateUserInput(input, { partial: false });

    const normalizedEmail = input.email.trim().toLowerCase();
    if (findByEmail(normalizedEmail)) {
      throw new ValidationError('A user with this email already exists');
    }

    const now = new Date().toISOString();
    const id = `usr_${nextId++}`;
    const localPasswordSeed = input.password || `local-demo-${id}`;
    const passwordHash = crypto.createHash('sha256').update(localPasswordSeed).digest('hex');
    const sessionToken = `tok_${crypto.randomBytes(12).toString('hex')}`;

    const record = {
      id,
      name: input.name.trim(),
      email: normalizedEmail,
      role: input.role ?? 'user',
      isActive: input.isActive ?? true,
      passwordHash,
      sessionToken,
      createdAt: now,
      updatedAt: now
    };

    users.set(id, record);
    return sanitizeUser(record);
  }

  /**
   * Finds a user by ID and returns sanitized public user data, or null if not found.
   * @param {string} id
   */
  function findUserById(id) {
    if (typeof id !== 'string' || !id.trim()) {
      throw new ValidationError('User ID must be a non-empty string');
    }
    const record = users.get(id);
    return sanitizeUser(record ?? null);
  }

  /**
   * Retrieves the internal user record (for auth checks only).
   * @param {string} id
   */
  function getInternalUserById(id) {
    if (typeof id !== 'string' || !id.trim()) {
      return null;
    }
    const record = users.get(id);
    return record ? { ...record } : null;
  }

  /**
   * Updates allowed profile fields on an existing user.
   * Role changes are intentionally excluded from standard profile updates.
   * @param {string} id
   * @param {object} updates
   */
  function updateUser(id, updates) {
    if (typeof id !== 'string' || !id.trim()) {
      throw new ValidationError('User ID must be a non-empty string');
    }
    const existing = users.get(id);
    if (!existing) {
      throw new NotFoundError(`User not found: ${id}`);
    }

    validateUserInput(updates, { partial: true });

    if ('email' in updates) {
      const normalizedEmail = updates.email.trim().toLowerCase();
      const duplicate = findByEmail(normalizedEmail);
      if (duplicate && duplicate.id !== id) {
        throw new ValidationError('A user with this email already exists');
      }
    }

    // Explicit allowlist prevents privilege escalation via mass assignment
    const updatedRecord = {
      ...existing,
      name: 'name' in updates ? updates.name.trim() : existing.name,
      email: 'email' in updates ? updates.email.trim().toLowerCase() : existing.email,
      isActive: 'isActive' in updates && updates.isActive !== undefined ? updates.isActive : existing.isActive,
      updatedAt: new Date().toISOString()
    };

    users.set(id, updatedRecord);
    return sanitizeUser(updatedRecord);
  }

  /**
   * Deletes a user by ID.
   * @param {string} id
   * @returns {boolean}
   */
  function deleteUser(id) {
    if (typeof id !== 'string' || !id.trim()) {
      throw new ValidationError('User ID must be a non-empty string');
    }
    if (!users.has(id)) {
      throw new NotFoundError(`User not found: ${id}`);
    }
    return users.delete(id);
  }

  /**
   * Lists all users with sensitive fields stripped.
   */
  function listUsers() {
    return Array.from(users.values()).map((user) => sanitizeUser(user));
  }

  return {
    createUser,
    findUserById,
    getInternalUserById,
    updateUser,
    deleteUser,
    listUsers
  };
}
