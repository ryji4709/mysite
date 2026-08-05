# mysite

A modern personal website built with [Vite](https://vite.dev/), [React](https://react.dev/), and TypeScript.

## Features

- Responsive landing page with hero, about, and projects sections
- Light/dark theme toggle (persisted to `localStorage`)
- Interactive guestbook — add and remove notes, stored locally in the browser

## Getting started

```bash
npm ci        # install dependencies (uses package-lock.json)
npm run dev   # start the dev server at http://localhost:5173
```

## Scripts

| Command         | Description                              |
| --------------- | ---------------------------------------- |
| `npm run dev`   | Start the Vite dev server with HMR       |
| `npm run build` | Type-check and build for production      |
| `npm run preview` | Preview the production build locally   |
| `npm run lint`  | Lint the codebase with oxlint            |

## Cloud Agent environment

This repo ships a [`.cursor/environment.json`](./.cursor/environment.json) so
Cursor Cloud Agents install dependencies with `npm ci` and run the dev server
in a persistent terminal automatically.
