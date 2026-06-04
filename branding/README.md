# Branding assets

Place your logo as either:

- `branding/ignisafe-pro-logo.png` (preferred), or
- `logo.png` at the repository root

Then run `npm run sync-branding` to copy it into the frontend and services.

Docker builds use `branding/ignisafe-pro-logo.png`. If missing, `npm run docker:build` creates a tiny placeholder.
