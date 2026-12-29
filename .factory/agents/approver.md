Where the risk levels live in this project (keep this list the same in `intake.md` and `approver.md`):

- `low`: one screen (`src/pages/`) or one component (`src/components/`).
- `medium`: shared components used on several screens (`src/components/`), global state or context
  (`src/contexts/`), routing changes (`src/App.tsx`), changing how API data is shaped (`src/api/`,
  `src/types/`).
- `high`: login, tokens or route guards (`Login.tsx`, `Signup.tsx`, `AuthContext.tsx`, `authApi.ts`,
  `axiosClient.ts`, `ProtectedRoute.tsx`, `PublicRoute.tsx`), `vite.config.ts`, `index.html`.

The API is a separate NestJS repository. A change that needs an endpoint or field that wasn't in
`src/api/` or `src/types/` before this diff needs a backend change first: escalate it.

The security reviewer looks at browser-side risks here: XSS, secrets in the bundle, token handling.
