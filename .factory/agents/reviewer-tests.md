- The suite is Vitest with React Testing Library. `.skip` and `xit` count as skipped tests.
- Tests use the page like a user would (`getByRole`, `getByText`, `userEvent`), not internal state or
  CSS class names.
- The API layer (`@/api/*`) is mocked; no test calls the real backend.
