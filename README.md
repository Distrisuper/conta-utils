# Conta Utils

Panel interno de herramientas contables. Hecho con **Next.js (App Router) + TypeScript + Tailwind + shadcn/ui**, pensado para desplegarse en **Vercel**.

Cada herramienta vive bajo `app/(panel)/herramientas/…` y se registra en `lib/tools.ts` (aparece en el sidebar y en el home). Todo el panel está protegido por una contraseña compartida.

## Herramientas

- **Rentabilidades mensuales** — elegís un año y ves la rentabilidad (con y sin fee) de cada mes en gráfico y tabla. Cada fila tiene un botón _Reescribir_ que dispara el cron que reescribe ese mes en Power BI.

## Variables de entorno

Copiá `.env.example` a `.env.local` y completá:

| Variable            | Descripción                                                       |
| ------------------- | ----------------------------------------------------------------- |
| `QUANTIX_API_BASE`  | Base de la API interna Quantix (sin barra final).                 |
| `PANEL_PASSWORD`    | Contraseña compartida para acceder al panel.                      |
| `AUTH_SECRET`       | Secreto para firmar la cookie de sesión (`openssl rand -hex 32`). |
| `CRON_API_BASE`     | Base de los crons (sin barra final).                              |
| `CRON_SECRET`       | Bearer token del cron para reescribir meses en Power BI.          |

En Vercel, cargá estas variables en **Project Settings → Environment Variables** (Production y Preview).

## Desarrollo

```bash
npm install
npm run dev
```

Abrí http://localhost:3000 → te redirige a `/login`.

## Build de producción

```bash
npm run build
npm start
```

## Arquitectura

- `proxy.ts` — protege todas las rutas (en Next.js 16 reemplaza a `middleware.ts`); sin sesión válida redirige a `/login`.
- `lib/auth.ts` — firma/verifica la cookie de sesión con HMAC (Web Crypto).
- `lib/quantix.ts` — cliente server-side de la API Quantix + tipos.
- `app/api/rentabilidad/mensual` — proxy server-side de la API (evita CORS y oculta la URL interna).
- `app/api/auth/{login,logout}` — inicio/cierre de sesión.
