# Testing Guidelines

Use TypeScript exclusively for application source and test files. React files containing JSX use the `.tsx` extension; tests use the `.test.ts` or `.spec.ts` extension. Do not add JavaScript source or test files.

All new features should include appropriate tests. Tests should be maintainable, isolated, independent, and follow established best practices.

## Unit Tests

- Use Jest to test individual functions and React components in isolation.
- Name unit test files with the `*.test.ts` convention.
- Place backend unit tests in `packages/backend/__tests__/`.
- Place frontend unit tests in `packages/frontend/src/__tests__/`.
- Name test files to match what they test (for example, `app.test.ts` for `app.ts`).

## Integration Tests

- Use Jest and Supertest to test backend API endpoints with real HTTP requests.
- Place integration tests in `packages/backend/__tests__/integration/`.
- Name integration test files with the `*.test.ts` convention.
- Use descriptive names that identify the API behavior being tested (for example, `todos-api.test.ts`).

## End-to-End Tests

- Use Playwright to test complete UI workflows through browser automation.
- Place E2E tests in `tests/e2e/`.
- Name E2E test files with the `*.spec.ts` convention and base the name on the user journey (for example, `todo-workflow.spec.ts`).
- Use the Page Object Model (POM) pattern.
- Run tests with one browser only.
- Limit the suite to 5-8 critical user journeys, focusing on happy paths and key edge cases rather than exhaustive coverage.

## Test Isolation

- Keep every test isolated and independent. Each test should set up its own data and must not rely on another test.
- Use setup and teardown hooks as needed so tests clean up their state and succeed across repeated runs.

## Port Configuration

- Configure ports through environment variables, with sensible defaults.
- The backend should use:

  ```ts
  const PORT = process.env.PORT ? Number(process.env.PORT) : 3030;
  ```

- The frontend uses React's default port of `3000` and should allow it to be overridden with the `PORT` environment variable.
- Environment-based ports allow CI/CD workflows to detect and configure ports dynamically.
