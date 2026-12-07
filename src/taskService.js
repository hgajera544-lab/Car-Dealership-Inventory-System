import { isAdmin, isAuthenticated, requireAuth, AuthorizationError } from './authService.js';
import { NotFoundError, ValidationError } from './userService.js';

const VALID_PRIORITIES = new Set(['low', 'medium', 'high']);

/**
 * Validates whether a user can access a task (read/modify).
 * Private tasks are restricted to their owner and admins.
 * @param {object | null | undefined} user
 * @param {object | null | undefined} task
 * @returns {boolean}
 */
export function validateTaskOwnership(user, task) {
  if (!isAuthenticated(user) || !task || typeof task !== 'object') {
    return false;
  }
  if (isAdmin(user)) {
    return true;
  }
  if (task.ownerId === user.id) {
    return true;
  }
  return !task.isPrivate;
}

/**
 * Creates an isolated in-memory Task Service instance.
 */
export function createTaskService() {
  const tasks = new Map();
  let nextId = 1;

  /**
   * Creates a new task owned by the authenticated user.
   * @param {object} user
   * @param {object} input
   */
  function createTask(user, input) {
    requireAuth(user);

    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new ValidationError('Task input must be an object');
    }
    if (typeof input.title !== 'string' || !input.title.trim()) {
      throw new ValidationError('Task title is required');
    }

    const priority = input.priority ?? 'medium';
    if (!VALID_PRIORITIES.has(priority)) {
      throw new ValidationError(`Invalid priority: ${priority}`);
    }

    if ('isPrivate' in input && typeof input.isPrivate !== 'boolean') {
      throw new ValidationError('isPrivate must be a boolean');
    }

    const now = new Date().toISOString();
    const task = {
      id: `tsk_${nextId++}`,
      title: input.title.trim(),
      description: typeof input.description === 'string' ? input.description.trim() : '',
      ownerId: user.id,
      isPrivate: Boolean(input.isPrivate),
      completed: Boolean(input.completed),
      priority,
      createdAt: now,
      updatedAt: now
    };

    tasks.set(task.id, task);
    return { ...task };
  }

  /**
   * Lists tasks visible to the authenticated user, with optional filters.
   * @param {object} user
   * @param {{ completed?: boolean, priority?: string, ownerId?: string }} [filters]
   */
  function getTasks(user, filters = {}) {
    requireAuth(user);

    const results = [];
    for (const task of tasks.values()) {
      if (!validateTaskOwnership(user, task)) {
        continue;
      }
      if (filters.completed !== undefined && task.completed !== filters.completed) {
        continue;
      }
      if (filters.priority !== undefined && task.priority !== filters.priority) {
        continue;
      }
      if (filters.ownerId !== undefined && task.ownerId !== filters.ownerId) {
        continue;
      }
      results.push({ ...task });
    }
    return results;
  }

  /**
   * Retrieves a single task by ID if the user has access.
   * @param {object} user
   * @param {string} taskId
   */
  function getTaskById(user, taskId) {
    requireAuth(user);
    if (typeof taskId !== 'string' || !taskId.trim()) {
      throw new ValidationError('Task ID must be a non-empty string');
    }

    const task = tasks.get(taskId) ?? null;
    if (!task) {
      return null;
    }

    if (!validateTaskOwnership(user, task)) {
      throw new AuthorizationError('You do not have access to this private task');
    }

    return { ...task };
  }

  /**
   * Updates an existing task while preserving unmodified fields.
   * Only the task owner or an admin can update a task.
   * @param {object} user
   * @param {string} taskId
   * @param {object} updates
   */
  function updateTask(user, taskId, updates) {
    requireAuth(user);
    if (typeof taskId !== 'string' || !taskId.trim()) {
      throw new ValidationError('Task ID must be a non-empty string');
    }
    if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
      throw new ValidationError('Task updates must be an object');
    }

    const existing = tasks.get(taskId);
    if (!existing) {
      throw new NotFoundError(`Task not found: ${taskId}`);
    }

    if (existing.ownerId !== user.id && !isAdmin(user)) {
      throw new AuthorizationError('Only the task owner or an admin can update this task');
    }

    if ('title' in updates && (typeof updates.title !== 'string' || !updates.title.trim())) {
      throw new ValidationError('Task title cannot be empty');
    }
    if ('priority' in updates && !VALID_PRIORITIES.has(updates.priority)) {
      throw new ValidationError(`Invalid priority: ${updates.priority}`);
    }
    if ('completed' in updates && typeof updates.completed !== 'boolean') {
      throw new ValidationError('completed must be a boolean');
    }
    if ('isPrivate' in updates && typeof updates.isPrivate !== 'boolean') {
      throw new ValidationError('isPrivate must be a boolean');
    }

    const updated = {
      ...existing,
      title: 'title' in updates ? updates.title.trim() : existing.title,
      description: 'description' in updates && typeof updates.description === 'string'
        ? updates.description.trim()
        : existing.description,
      completed: 'completed' in updates ? updates.completed : existing.completed,
      isPrivate: 'isPrivate' in updates ? updates.isPrivate : existing.isPrivate,
      priority: 'priority' in updates ? updates.priority : existing.priority,
      updatedAt: new Date().toISOString()
    };

    tasks.set(taskId, updated);
    return { ...updated };
  }

  /**
   * Deletes a task by ID. Only the task owner or an admin may delete it.
   * @param {object} user
   * @param {string} taskId
   * @returns {boolean}
   */
  function deleteTask(user, taskId) {
    requireAuth(user);
    if (typeof taskId !== 'string' || !taskId.trim()) {
      throw new ValidationError('Task ID must be a non-empty string');
    }

    const existing = tasks.get(taskId);
    if (!existing) {
      throw new NotFoundError(`Task not found: ${taskId}`);
    }

    if (existing.ownerId !== user.id && !isAdmin(user)) {
      throw new AuthorizationError('Only the task owner or an admin can delete this task');
    }

    return tasks.delete(taskId);
  }

  return {
    createTask,
    getTasks,
    getTaskById,
    updateTask,
    deleteTask
  };
}
