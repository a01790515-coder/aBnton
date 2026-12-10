# Design — Aventón

## 1. Arquitectura general

```
React (Vite) + TypeScript
├── UI: Tailwind CSS + Lucide Icons
├── Mapa: Leaflet + OpenStreetMap (tiles)
├── Estado global: React Context (AppStore) + reducer
├── Persistencia: localStorage ("db relacional" serializada)
└── i18n: diccionario ES/EN + hook useT()
```

### Tablas simuladas (localStorage keys bajo `aventon.db`)

- `users` — perfil, documentos, vehículo, coords, estado de aprobación.
- `trips` — ofertas (conductor) y solicitudes (pasajero): origen, destino, fecha, hora, cupo.
- `bookings` — relación trip↔pasajero (cupo, estado confirmado/cancelado).
- `messages` — chat entre usuarios desbloqueados.
- `evidences` — fotos capturadas, estado `pending_admin_review | approved | rejected`.
- `credits` — por usuario: horas pasajero/conductor, pending_balance, puntos, co2.
- `session` — campus, userId autenticado, rol activo, idioma.

## 2. Árbol de navegación (rutas)

```
/onboarding/campus        (Pantalla 1)
   └─> /onboarding/auth    (Pantalla 2, @tec.mx)
          └─> /onboarding/register (Pantalla 3)  ──[aprobado]──┐
                                                               ▼
/home  (Hub: switch rol + publicar)
 ├─ /agenda           → viajes futuros (cupo máx 4)
 ├─ /mapa             → Barra de Horas + pines por proximidad
 │     └─ /chat/:userId      (pin → chat; bloqueado si no hay proximidad)
 │            └─ /perfil/:userId  (cabecera chat → perfil de otros)
 ├─ /ley-de-vaso      → /impacto  (reglas + Vaso + CO₂)
 ├─ /config           → tabs Lenguaje | Perfil
 ├─ /meta             → paso1 pickup → paso2 evidencia(cámara) → paso3 confirmación
 └─ /admin            (oculto) aprobar registros + validar evidencias
```

### Guarded routes (máquina de estados de acceso)

```
            campus?        no → /onboarding/campus
              │ sí
            auth @tec.mx?  no → /onboarding/auth
              │ sí
            registro aprobado? no → /onboarding/register
              │ sí
              ▼
            /home (y todas las ramas)
```

## 3. Máquina de estados — Rama Meta (ejecución de viaje)

```
IDLE ──(hay viaje activo)──> META_READY
META_READY ──"Pasajero recogido — anotar hora"──> PICKED_UP (set pickup_timestamp)
PICKED_UP  ──"Mandar evidencia" (cámara en vivo)──> EVIDENCE_CAPTURED (foto -> pending_admin_review)
EVIDENCE_CAPTURED ──submit──> CONFIRMED ("Se actualizan el vaso y el impacto" = pendientes)
                                   │
   Admin aprueba evidencia ───────┘──> credits += (matriz + horas + co2)  (de pending → approved)
```

## 4. Máquina de estados — Proximidad / desbloqueo

```
LOCKED (default)
  ├─ dist(pasajero, origen_o_ruta) ≤ 500m  ─┐
  └─ desvío_estimado ≤ 5 min                 ├─> UNLOCKED (mapa pin visible, chat y perfil abiertos)
                                             ┘
cualquier otro caso => LOCKED (pin atenuado, chat/perfil bloqueados)
```

## 5. Motor "El Vaso" (fórmulas)

- **Meta activa** `G ∈ {60,120,180}`, base de conductor `B = G/2` repartida 50/50.
- **Puntos de conductor por viaje** = `BONUS[G][nPax]` (matriz RF-5.3).
  - Internamente 1 "punto base" equivale a `B/ (bloques)`; para el prototipo los puntos de la
    matriz se acumulan hacia la **cuota de conductor** `G/2` (en "unidades de crédito").
- **Horas pasajero** se acumulan por duración real de viajes como pasajero.
- **Regla 50/50:** `creditedDriver = min(driverPoints, passengerHours)`; el resto
  `driverPoints − passengerHours` (si > 0) va a `pending_balance`.
- **Progreso del Vaso** = `creditedPassenger + creditedDriver` topado a `G`, con desglose
  mitad/mitad para la visualización.
- **CO₂ ahorrado** = `Σ (km_viaje × pax × 0.21)` sobre viajes **aprobados**.

## 6. Proximidad (geo)

- `haversine(a, b)` → metros.
- `detourMinutes(driverOrigin, driverDest, paxPoint)` ≈
  `((dist(O,P)+dist(P,D) − dist(O,D)) / velocidadMedia)` en minutos (vel ≈ 30 km/h urbano).
- `isUnlocked = dist ≤ 500 || detour ≤ 5`.

## 7. Componentes clave

- `AppStore` (context + reducer + persistencia).
- `GuardedRoute`.
- `AppHeader` (switch rol, idioma rápido, acceso admin discreto).
- `VasoGraph` (SVG graduado 60/120/180, split usuario/conductor).
- `LeafletMap` (pines near/far, atenuados si locked).
- `CameraCapture` (getUserMedia + fallback canvas simulado).
- `BarraDeHoras` (slider temporal que filtra pines).

## 8. Paleta / branding

Azul Tec (`#0033A0`) + acentos. Tailwind con tokens. Diseño mobile-first centrado.
