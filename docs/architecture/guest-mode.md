# Guest Mode

Watch Time supports guest use as an application behavior, not a deployment
mode. Opening the dashboard without an authenticated session creates a temporary
browser-local profile instead of redirecting to login.

Guest data is stored in the browser under the versioned
`watch-time:guest:v1` local-storage key. It is available only in that browser
profile and may be removed by clearing site data. Guest requests do not create a
default database user and cannot access authenticated API resources.

Registering, signing in, sessions, and account settings are handled by Clerk.
Authenticated API requests use verified Clerk bearer tokens, while application
data remains PostgreSQL-backed. A future conversion flow can explicitly import local
guest state into an account; guest data must not be silently merged.
