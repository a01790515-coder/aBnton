# Requirements — Aventón (Carpooling Universitario Tec de Monterrey)

## Visión

Plataforma web de **carpooling universitario exclusivo** para la comunidad del Tecnológico
de Monterrey (`@tec.mx`). El objetivo **no es monetario**: la movilidad compartida acredita
**horas de impacto / servicio social comunitario**. Un estudiante debe equilibrar su rol como
**pasajero** y como **conductor** (regla 50/50) para llenar "El Vaso" y alcanzar metas de
**60h, 120h y 180h**.

Prototipo funcional con **datos simulados (mock data)** persistidos en `localStorage`,
simulando una base de datos relacional.

---

## Requisitos funcionales

### RF-1 Onboarding lineal (rutas protegidas)

- **RF-1.1** El usuario debe seleccionar un **campus** (Monterrey, Santa Fe, CDMX, Guadalajara,
  Querétaro, Puebla) antes de continuar.
- **RF-1.2** Login simulado "Google Auth" que valida estrictamente el correo con el patrón
  `^[a-zA-Z0-9._%+-]+@tec\.mx$`. Cualquier dominio externo se **bloquea** con mensaje de error.
- **RF-1.3** Registro completo obligatorio antes de acceder al Home:
  - Documentos: licencia de conducir, ID escolar `@tec.mx`, placas y datos del coche.
  - Perfil social: objetivo en la app, descripción, gusto musical.
  - Botón **"Simular aprobación de Admin"** para pruebas rápidas.
- **RF-1.4** Las rutas del Home y ramas están **protegidas**: no se accede sin campus +
  auth válida + registro aprobado.

### RF-2 Home Hub y 6 ramas

- **RF-2.1** La cabecera del Home incluye un **switch Conductor / Pasajero en vivo** y un botón
  para **publicar viaje/solicitud**.
- **RF-2.2** Las 6 ramas exactas desde Home:
  1. **Agenda** → Viajes agendados futuros (cupo máx. 4, cancelar/confirmar).
  2. **Mapa y Proximidad** → Barra de Horas filtra pines por proximidad; pin → Chat
     (mensajes pre-pensados o abiertos); cabecera del Chat → Perfil de otros.
  3. **Ley de Vaso** → Impacto (reglas + Vaso graduado + CO₂ ahorrado).
  4. **Configuración** → pestañas **Lenguaje** (ES/EN funcional) y **Perfil** (edición).
  5. **Meta** (viaje activo): Paso 1 recoger pasajero (timestamp), Paso 2 evidencia (cámara
     en vivo), Paso 3 confirmación (actualiza vaso e impacto pendientes/aprobados).
  6. **Panel de Administrador** (oculto): aprobar registros y validar fotos de evidencia.

### RF-3 Roles dinámicos y publicación bidireccional

- **RF-3.1** Alternancia instantánea Conductor ↔ Pasajero sin cerrar sesión.
- **RF-3.2** Conductores publican **ofertas de ruta**; pasajeros publican **solicitudes**.
  Ambos definen origen, destino (campus o regreso), fecha, hora y cupo (**máx. 4**).

### RF-4 Algoritmo de proximidad y privacidad

- **RF-4.1** Mapa, perfiles y chat **bloqueados por defecto**.
- **RF-4.2** Se habilitan sólo si se cumple al menos una condición geoespacial (coordenadas GPS
  reales alrededor del campus):
  - **Condición 1 (radio directo):** distancia ≤ **500 m** entre pasajero y origen/ruta.
  - **Condición 2 (desvío de ruta):** recoger al pasajero implica desvío ≤ **5 min**.

### RF-5 Motor de "El Vaso" (acreditación)

- **RF-5.1 Regla 50/50:** mínimo 50% como Pasajero y 50% como Conductor.
  - 60h → 30h/30h (bloque mínimo 15/15 para desbloquear).
  - 120h → 60h/60h (bloque 30/30).
  - 180h → 90h/90h (bloque 45/45).
- **RF-5.2 pending_balance:** el excedente de conductor sin cubrir el 50% de pasajero queda
  en `pending_balance` hasta equilibrar.
- **RF-5.3 Matriz de bonificación por pasajeros** (puntos a cuota de conductor):
  | Meta (base) | 1 pax | 2 pax | 3 pax | 4 pax |
  |---|---|---|---|---|
  | 60h (30) | 30 | 60 | 60 | 90 |
  | 120h (60) | 60 | 90 | 120 | 180 |
  | 180h (90) | 90 | 120 | 180 | 180 |
- **RF-5.4 Impacto ambiental:** `km × pasajeros × 0.21 kg CO₂` por viaje validado.
- **RF-5.5 Vaso visual:** contenedor graduado con marcas 60/120/180, dividido 50% Usuario /
  50% Conductor.

### RF-6 Validación por fotografía en tiempo real

- **RF-6.1** En "Mandar evidencia": **prohibido** `<input type="file">` / galería.
- **RF-6.2** Usar `navigator.mediaDevices.getUserMedia` (o `capture="environment"`) con
  **fallback simulado** de cámara para entornos sin cámara.
- **RF-6.3** La foto se guarda con estado `pending_admin_review`; el Vaso e Impacto se
  actualizan sólo cuando el admin aprueba.

### RF-7 Internacionalización

- **RF-7.1** Toda la app funciona en **Español / Inglés**, conmutable desde Configuración.

---

## Requisitos no funcionales

- **RNF-1** Stack: React + TypeScript + Tailwind CSS + Lucide Icons + Leaflet (OpenStreetMap).
- **RNF-2** Persistencia en `localStorage` simulando BD relacional (users, trips, messages,
  evidences, credits).
- **RNF-3** Datos precargados: usuarios cercanos (<500 m) y lejanos (>500 m) para comprobar el
  bloqueo de chat/mapa; viajes activos.
- **RNF-4** Debe poder recorrerse el árbol de navegación completo de principio a fin.
