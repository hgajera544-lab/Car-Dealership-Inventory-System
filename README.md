# codzee-review-lab

A lightweight, dependency-free Node.js (ES Modules) User and Task Management application built specifically to evaluate AI-powered GitHub Pull Request review tools such as **Codzee.io**.

## Overview

This repository maintains:
- **`main`**: A clean, fully functional baseline where all modules and unit tests pass.
- **`test/codzee-ai-review`** *(separate PR testing branch)*: Introduces realistic, intentional security, authorization, validation, and runtime bugs for PR review benchmarking.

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
