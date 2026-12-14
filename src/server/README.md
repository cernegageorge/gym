# src/server

Business logic and database access, shared by the web app (server actions, pages) and the JSON API (`app/api/**`).

One folder per domain: `programs/`, `workout-sessions/`, `exercises/`, `statistics/`, `users/`, `leaderboard/`,
`feedback/`, `admin/`.

| File | Holds | May import |
| --- | --- | --- |
| `*.repository.ts` | Prisma queries, nothing else | `@/server/db` |
| `*.service.ts` | Rules: ownership, uniqueness, what to update | its repository, pure helpers, `@/server/errors` |
| other `*.ts` | Pure calculations (progress, 1RM, volume, selection), with a `*.test.ts` next to them | nothing with I/O |

Rules:

- **Prisma only in repositories.** ESLint rejects `@/server/db` anywhere else, except the auth adapter
  (`better-auth.ts`) and the premium module with its billing routes.
- **Services never read the session or the request.** The caller authenticates and passes the user id:
  server actions with `auth.api.getSession` / `authenticatedActionClient`, API routes with
  `getMobileCompatibleSession`. A user id from a request body is never trusted.
- **Services throw `ServerError(code, message)`** for a request that cannot be served. Actions let it surface
  (next-safe-action shows its message); API routes map it with `httpStatusOf`.
- **No `"use server"` here.** Every function a `"use server"` file exports can be called from the browser
  with any arguments; services take a user id, so they must not be exposed that way.
- `revalidatePath`, cookies and analytics stay in the action or route.
