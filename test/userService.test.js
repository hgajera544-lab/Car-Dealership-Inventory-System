import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  createUserService,
  validateUserInput,
  ValidationError,
  NotFoundError
} from '../src/userService.js';

describe('userService', () => {
  let userService;

  beforeEach(() => {
    userService = createUserService();
  });

  it('creates a user and strips sensitive internal fields', () => {
    const user = userService.createUser({
      name: 'Alice Johnson',
      email: 'ALICE@Example.com'
    });

    assert.equal(user.id, 'usr_1');
    assert.equal(user.name, 'Alice Johnson');
    assert.equal(user.email, 'alice@example.com');
    assert.equal(user.role, 'user');
    assert.equal(user.isActive, true);
    assert.equal('passwordHash' in user, false);
    assert.equal('sessionToken' in user, false);
  });

  it('finds an existing user by ID and returns null for unknown ID', () => {
    const created = userService.createUser({ name: 'Bob', email: 'bob@example.com' });
    const found = userService.findUserById(created.id);

    assert.equal(found.id, created.id);
    assert.equal(found.email, 'bob@example.com');
    assert.equal('passwordHash' in found, false);
    assert.equal(userService.findUserById('usr_999'), null);
  });

  it('updates allowed user fields without allowing role privilege escalation', () => {
    const created = userService.createUser({ name: 'Carol', email: 'carol@example.com' });
    const updated = userService.updateUser(created.id, {
      name: 'Carol Danvers',
      role: 'admin'
    });

    assert.equal(updated.name, 'Carol Danvers');
    assert.equal(updated.email, 'carol@example.com');
    assert.equal(updated.role, 'user');
  });

  it('deletes an existing user and throws NotFoundError for missing user', () => {
    const created = userService.createUser({ name: 'Dave', email: 'dave@example.com' });
    assert.equal(userService.deleteUser(created.id), true);
    assert.equal(userService.findUserById(created.id), null);
    assert.throws(() => userService.deleteUser(created.id), NotFoundError);
  });

  it('rejects empty or malformed email addresses during validation', () => {
    assert.throws(() => validateUserInput({ name: 'Eve', email: '' }), ValidationError);
    assert.throws(() => validateUserInput({ name: 'Eve', email: 'not-an-email' }), ValidationError);
    assert.throws(() => userService.createUser({ name: 'Eve', email: 'bad@' }), ValidationError);
  });

  it('rejects duplicate email addresses', () => {
    userService.createUser({ name: 'User One', email: 'dup@example.com' });
    assert.throws(
      () => userService.createUser({ name: 'User Two', email: 'DUP@example.com' }),
      ValidationError
    );
  });
});
