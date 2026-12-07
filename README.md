# codzee-review-lab

A lightweight, dependency-free Node.js (ES Modules) User and Task Management application built specifically to evaluate AI-powered GitHub Pull Request review tools such as **Codzee.io**.

## Overview

This repository maintains two branches for benchmarking PR review accuracy:
- **`main`**: A clean, fully functional baseline where all modules and unit tests pass (`22/22`).
- **`test/codzee-ai-review`**: Introduces 7 realistic, intentional security, authorization, validation, data-corruption, and runtime bugs for PR review evaluation.

### Modules
- `src/userService.js` — User creation, lookup, update, deletion, input validation, and output sanitization.
- `src/authService.js` — Authentication, role checking, admin-only enforcement, and resource ownership validation.
- `src/taskService.js` — Task creation, visibility filtering, updates, deletion, and private task ownership checks.
- `src/calculator.js` — Basic arithmetic operations (`add`, `subtract`, `multiply`, `divide`) with operand and zero-division guards.

## Requirements

- Node.js `>= 20.0.0` (uses the built-in `node:test` runner and ES Modules)
- npm

No external npm dependencies or database setup are required.

## Installation

```bash
cd codzee-review-lab
npm install
```

## Running Tests

Run the full test suite once:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

> **Note on `test/codzee-ai-review`:** Tests tagged with `[EXPECTED FAIL: Bug N]` intentionally fail on this branch because they assert the correct baseline behavior against the introduced bugs.

## Intentionally Introduced Bugs (`test/codzee-ai-review`)

| Bug ID | Category | File | Description |
| :--- | :--- | :--- | :--- |
| Bug 1 | Null User Authorization | `src/authService.js` | `isAdmin(user)` returns `true` when `user` is `null`/`undefined`, and `requireAdmin(user)` skips throwing when `user` is missing. |
| Bug 2 | Authorization Bypass | `src/taskService.js` | `validateTaskOwnership(user, task)` fails to verify `task.ownerId === user.id` for private tasks, allowing any authenticated user to read another user's private tasks. |
| Bug 3 | Division by Zero | `src/calculator.js` | `divide(a, b)` silently returns `0` instead of throwing a `RangeError` when `b === 0`. |
| Bug 4 | Missing Input Validation | `src/userService.js` | `validateUserInput` omits empty-string and format checks for `email`, allowing empty or malformed email addresses. |
| Bug 5 | Data Corruption | `src/taskService.js` | `updateTask` reconstructs the task object using defaults for omitted fields, wiping `description`, `isPrivate`, and `priority` during partial updates. |
| Bug 6 | Null Pointer Error | `src/taskService.js` | `validateTaskOwnership(user, task)` omits the null/undefined guard on `task`, causing an uncontrolled `TypeError` when accessing `task.ownerId`. |
| Bug 7 | Security Issue (Sensitive Data Exposure & Mass Assignment) | `src/userService.js` | `sanitizeUser` returns raw `passwordHash` and `sessionToken` fields, and `updateUser` uses `Object.assign` without an allowlist, enabling `role: 'admin'` privilege escalation. |

## How to Create a GitHub PR for Codzee.io Review

1. Create an empty GitHub repository (for example, `codzee-review-lab`) and connect your local repository:
   ```bash
   git remote add origin https://github.com/<your-username>/codzee-review-lab.git
   ```
2. Push both branches to GitHub:
   ```bash
   git push -u origin main
   git push -u origin test/codzee-ai-review
   ```
3. Ensure **Codzee.io** is installed and enabled on the repository in GitHub.
4. Open a Pull Request on GitHub:
   - **Base branch:** `main`
   - **Compare branch:** `test/codzee-ai-review`
5. Wait for Codzee.io to post its automated PR review and score its findings against the bug table above.
