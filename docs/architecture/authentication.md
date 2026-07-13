# Authentication

Clerk owns account registration, sign-in, session lifecycle, account settings,
and account deletion. The React Router root installs `clerkMiddleware()`, loads
auth state with `rootAuthLoader()`, and wraps the application in
`ClerkProvider`.

Server loaders obtain a short-lived Clerk session token and send it to the API
as a bearer token. The API verifies its signature and Clerk instance before
using the Clerk subject. Production also restricts the token's authorized party
to `APP_URL`; development permits alternate localhost ports. On first
authenticated access, Watch Time creates a local `users` row and a `clerk`
entry in `auth_identities`.

## Account deletion

Configure a Clerk webhook endpoint for the `user.deleted` event at:

```text
POST /v1/webhooks/clerk
```

The handler verifies the Standard Webhooks signature with
`CLERK_WEBHOOK_SIGNING_SECRET`, then deletes the local user mapped to the Clerk
subject. Foreign keys use `on delete cascade`, so the same transaction removes
that user's identities, watch events, media state, watchlist entries,
and ratings. Replayed deletion events are safe when the local user is already
absent.

The webhook secret is optional for basic local startup. When it is absent, the
endpoint returns `503` and no lifecycle event is processed. Production config
requires it so account deletion cannot leave user-owned application data behind.

Guest data is unrelated to Clerk accounts and remains in browser local storage.
It is not silently attached to or deleted with an account.
