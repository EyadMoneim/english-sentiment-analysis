# Frontend Application (`frontend/`)

Minimal **React + Vite + TypeScript** application foundation intended for Windows at `http://localhost:5173`. It communicates with the FastAPI backend at `http://localhost:8000` once application features are implemented.

> **Status:** The Vite/TypeScript entry points and a placeholder app shell are present. Prediction, comparison, and API client features have not been implemented.

## Start

```powershell
npm install
npm run dev
```

## Foundation Files

- `index.html` — Vite document entry point.
- `vite.config.ts` — React plugin and local development server settings.
- `tsconfig.json` — TypeScript compiler settings.
- `src/main.tsx` and `src/App.tsx` — React entry point and placeholder shell.
- `src/api/`, `src/components/`, `src/pages/`, `src/types/`, and `src/hooks/` — reserved for future application code.
