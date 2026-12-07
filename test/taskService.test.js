import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createTaskService, validateTaskOwnership } from '../src/taskService.js';
import { AuthorizationError } from '../src/authService.js';
import { NotFoundError, ValidationError } from '../src/userService.js';

describe('taskService', () => {
  let taskService;
  const alice = { id: 'usr_1', role: 'user', isActive: true };
  const bob = { id: 'usr_2', role: 'user', isActive: true };
  const admin = { id: 'usr_3', role: 'admin', isActive: true };

  beforeEach(() => {
    taskService = createTaskService();
  });

  it('creates a task and lists visible tasks for users [EXPECTED FAIL: Bug 2]', () => {
    const publicTask = taskService.createTask(alice, {
      title: 'Write docs',
      description: 'Draft README',
      priority: 'high',
      isPrivate: false
    });
    const privateTask = taskService.createTask(alice, {
      title: 'Secret roadmap',
      description: 'Internal Q4 notes',
      isPrivate: true
    });

    assert.equal(publicTask.ownerId, alice.id);
    assert.equal(taskService.getTasks(alice).length, 2);
    assert.equal(taskService.getTasks(bob).length, 1);
    assert.equal(taskService.getTasks(bob)[0].id, publicTask.id);
    assert.equal(taskService.getTasks(admin).length, 2);
    assert.equal(privateTask.isPrivate, true);
  });

  it('prevents non-owners from accessing another user private task [EXPECTED FAIL: Bug 2]', () => {
    const privateTask = taskService.createTask(alice, {
      title: 'Alice private task',
      isPrivate: true
    });

    assert.equal(validateTaskOwnership(alice, privateTask), true);
    assert.equal(validateTaskOwnership(bob, privateTask), false);
    assert.equal(validateTaskOwnership(admin, privateTask), true);
    assert.throws(() => taskService.getTaskById(bob, privateTask.id), AuthorizationError);
  });

  it('handles null or undefined tasks safely during ownership checks [EXPECTED FAIL: Bug 6]', () => {
    assert.equal(validateTaskOwnership(alice, null), false);
    assert.equal(validateTaskOwnership(alice, undefined), false);
    assert.equal(taskService.getTaskById(alice, 'tsk_missing'), null);
  });

  it('updates a single task field without corrupting existing fields [EXPECTED FAIL: Bug 5]', () => {
    const created = taskService.createTask(alice, {
      title: 'Review PR',
      description: 'Check security findings',
      priority: 'high',
      isPrivate: true
    });

    const updated = taskService.updateTask(alice, created.id, { completed: true });

    assert.equal(updated.completed, true);
    assert.equal(updated.title, 'Review PR');
    assert.equal(updated.description, 'Check security findings');
    assert.equal(updated.priority, 'high');
    assert.equal(updated.isPrivate, true);
  });

  it('deletes a task only for owner or admin', () => {
    const task = taskService.createTask(alice, { title: 'Temporary task' });

    assert.throws(() => taskService.deleteTask(bob, task.id), AuthorizationError);
    assert.equal(taskService.deleteTask(alice, task.id), true);
    assert.throws(() => taskService.deleteTask(alice, task.id), NotFoundError);
  });

  it('validates task input on creation', () => {
    assert.throws(() => taskService.createTask(alice, { title: '' }), ValidationError);
    assert.throws(() => taskService.createTask(alice, { title: 'Test', priority: 'urgent' }), ValidationError);
  });

  it('allows task owner to read their own private task', () => {
    const privateTask = taskService.createTask(alice, {
      title: 'Personal checklist',
      isPrivate: true
    });
    const fetched = taskService.getTaskById(alice, privateTask.id);
    assert.equal(fetched.title, 'Personal checklist');
  });

  it('filters tasks by completion status for the owner', () => {
    const taskA = taskService.createTask(alice, { title: 'Task A', completed: false });
    taskService.createTask(alice, { title: 'Task B', completed: true });

    const pending = taskService.getTasks(alice, { completed: false });
    assert.equal(pending.length, 1);
    assert.equal(pending[0].id, taskA.id);
  });
});
