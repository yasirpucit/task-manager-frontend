This is a Vite + React + TypeScript single-page app: all of it is public in the browser. Access
control belongs in the backend API, which is a separate repository.

Also look for:

- XSS: `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, Markdown or HTML from user
  data rendered without sanitizing (e.g. DOMPurify), `href`/`src` built from user data.
- Secrets in the bundle: every `VITE_*` variable is public once built.
- Tokens: new code storing auth tokens in localStorage or sessionStorage. The existing
  `localStorage.accessToken` (`AuthContext.tsx`, `axiosClient.ts`) is known, not a finding.
- Open redirects: navigating to a URL taken from query params without checking it's internal.
- Data exposure: `console.log` of task data, user info or API responses; raw server errors in the UI.
- Browser APIs: `postMessage` listeners without an origin check, new iframes.
- Dependencies: new npm packages, and scripts loaded from CDNs in `index.html`.

Always escalate changes to `vite.config.ts` or to the scripts in `index.html`.
