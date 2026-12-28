# Coding Guidelines

- **Use TypeScript:** Keep app code and tests in TypeScript (`.ts` or `.tsx` for JSX). Avoid `any`; define clear types for API data and component props.
- **Keep code focused:** Use descriptive names and small functions that do one thing.
- **Follow React patterns:** Prefer functional components and hooks; keep rendering separate from API and business logic where practical.
- **Validate inputs:** Check user input and API request data before processing.
- **Handle errors explicitly:** Show useful UI feedback and return appropriate API status codes; avoid silently swallowing failures.
- **Keep API behavior consistent:** Use predictable response shapes and HTTP methods/status codes.
- **Test changes:** Add isolated tests for new behavior, and keep tests independent of run order.
- **Protect sensitive data:** Never commit credentials, tokens, or secrets.
- **Document meaningful decisions:** Update the relevant docs when behavior or conventions change.
