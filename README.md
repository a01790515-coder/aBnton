# Aventón 🚗 · Carpooling universitario con impacto (Tec de Monterrey) — v1

Carpooling **exclusivo `@tec.mx`** orientado a acreditar **horas de servicio social** mediante
movilidad compartida (sin dinero). La app corre en **dos modos**:

- **Prototipo (mock):** datos simulados en `localStorage`. Es el default sin configuración.
- **Producción (Supabase):** base de datos real + Google Auth `@tec.mx`. Se activa al poner las
  llaves en `.env` (ver `docs/SETUP_SUPABASE.md`).

## Stack
React + TypeScript + Vite · Tailwind · Lucide · Leaflet (OpenStreetMap) · React Router · Supabase.

## Correr

```bash
npm install
npm run dev      # http://localhost:5173  (modo mock si no hay .env)
npm run build    # typecheck + build de producción
```

Para producción: copia `.env.example` → `.env`, pon `VITE_SUPABASE_URL` y
`VITE_SUPABASE_ANON_KEY`, y sigue `docs/SETUP_SUPABASE.md`.

## Recorrido

1. **Campus** → uno de los 6 (coordenadas GPS reales).
2. **Auth** → `@tec.mx`. En producción: botón real de Google con candado de dominio (los correos
   que no son `@tec.mx` se rechazan **en silencio**). En mock: correo simulado con validación.
3. **Registro** → documentos, vehículo, **género**, perfil, meta, y **aviso de privacidad
   obligatorio**. Opción *solo viajar con mi mismo género*. En mock: botón *Simular aprobación*.
4. **Home** → switch **Conductor/Pasajero**, **Publicar**, **Barra de Horas**, mini-Vaso y CO₂.
5. Ramas:
   - **Agenda**: viajes futuros, cupo máx. 4, confirmar/cancelar (respeta filtro de género).
   - **Mapa**: pines por proximidad; lejanos (>500 m) **bloqueados** 🔒; cercanos (≤500 m o
     ≤5 min de desvío) desbloqueados. Filtro de género activo si lo elegiste.
   - **Chat** → mensajes pre-pensados o abiertos → **Perfil de otros**.
   - **Ley de Vaso** → **Impacto**: regla 50/50, matriz, Vaso graduado, CO₂.
   - **Configuración**: **Lenguaje** (ES/EN) y **Perfil**.
   - **Meta** (viaje activo): **verificación por GPS** — desliza para iniciar → rastreo de
     ubicación → desliza para terminar → si coincidieron ≥70% a ≤100 m se auto-valida; si no,
     exige **foto de respaldo**. Todo queda `pending_admin_review`.
   - **Admin**: aprueba registros y evidencias; muestra el resultado GPS. Al aprobar se actualizan
     Vaso e Impacto (vía RPC transaccional en Supabase).

## Motor "El Vaso"
- **Regla 50/50**: el crédito de conductor no rebasa las horas de pasajero; el excedente va a
  `pending_balance`. Metas 60/120/180, bloques 15/30/45. (`src/lib/vaso.ts`)
- **Matriz de bonificación** por nº de pasajeros (1–4): `BONUS_MATRIX`.
- **CO₂** = `km × pasajeros × 0.21 kg` sobre viajes aprobados.

## Verificación de viajes por GPS
- `src/lib/tripVerify.ts` — motor (umbrales: 100 m / 70% / ≤500 m al campus) + simulador.
- `src/lib/useGeoTracker.ts` — rastreo en vivo con fallback simulado.
- `src/components/SwipeAction.tsx` — deslizar para iniciar/terminar.
- La traza solo se registra **entre inicio y fin**; nunca después.

## Supabase (producción)
- Esquema y seguridad en `supabase/migrations/` (ejecutar `0001`→`0005` en orden).
- Guía completa: `docs/SETUP_SUPABASE.md`.
- Candado `@tec.mx` en 3 capas: OAuth interno del Workspace + `hd=tec.mx` + trigger en la BD.

## Especificación y docs
- `.kiro/specs/aventon/` → `requirements.md`, `design.md`, `tasks.md`.
- `docs/` → presentación (`.pptx` y `.html` interactiva), setup de Supabase.

## Notas
- Aviso de privacidad (`src/components/PrivacyNotice.tsx`): **borrador** conforme a la LFPDPPP,
  pendiente de revisión legal del Tec antes del lanzamiento.
- Reiniciar demo (mock): Configuración → *Reiniciar datos de prueba*.
