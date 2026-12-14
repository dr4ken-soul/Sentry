/**
 * Better Auth serves its API under `basePath`. The application mounts the auth
 * handler at `auth/*` (see `app/routes.ts`), so the base path must match
 * exactly or every auth request — including the Google OAuth sign-in and
 * callback — answers 404.
 */
export const AUTH_BASE_PATH = "/auth";
