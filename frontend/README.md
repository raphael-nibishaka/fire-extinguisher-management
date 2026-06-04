# React + TypeScript Frontend Template

Project-agnostic starter: routing, API client, React Query, icons. **No color palette** — add your own theme per project.

## Dependencies

| Package | Role |
|---------|------|
| react, react-dom | UI |
| react-router-dom | Routing |
| @tanstack/react-query | Server state / caching |
| axios | HTTP client |
| lucide-react | Icons |

No CSS framework included. Use `src/styles/theme.css` or bring Tailwind/MUI/etc.

## Quick start

```bash
npm install
cp .env.example .env.local   # set VITE_APP_NAME, VITE_API_BASE_URL
npm run dev
```

## Adapt to a new project

1. **`.env.local`** — `VITE_APP_NAME`, `VITE_API_BASE_URL`
2. **`src/styles/theme.css`** — copy from `theme.example.css`, set `--color-*` tokens
3. **`src/index.css`** — uncomment `@import './styles/theme.css'`
4. **`src/config/navigation.ts`** — sidebar routes
5. **`vite.config.ts`** — proxy target for your backend port
6. **`src/api/`** + **`src/hooks/`** — new endpoints

## Structure

```
src/
├── api/              # Axios client & endpoints
├── components/
│   ├── layout/       # Shell (sidebar, header, footer)
│   └── ui/           # Button, Card, Alert, Spinner
├── config/           # env, navigation
├── hooks/            # React Query hooks
├── layouts/
├── pages/
├── providers/
├── routes/
└── styles/           # tokens, layout, components (+ theme)
```

## Backend

Dev proxy: `/api` → `http://localhost:8080`. Implement `GET /api/health` → `{ "status": "ok" }`.

## Scripts

- `npm run dev` — development
- `npm run build` — production build
- `npm run preview` — preview build
- `npm run lint` — ESLint
