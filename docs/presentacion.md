---
marp: true
title: "Aventón · Carpooling con impacto"
paginate: true
---

# 🚗 Aventón

### Carpooling universitario con impacto
#### Tecnológico de Monterrey

Movilidad compartida que **acredita horas de servicio social comunitario**.
Sin dinero de por medio — el valor es el impacto.

*Prueba piloto · Servicio Social*

---

# El problema

- Cientos de estudiantes viajan **solos** al mismo campus, a las mismas horas.
- Más autos = más tráfico, más CO₂, más costo para cada quien.
- Acreditar **horas de servicio social** suele requerir trámites y traslados extra.

> ¿Y si el propio trayecto al Tec contara como impacto comunitario?

---

# Qué es Aventón

Una plataforma **exclusiva de la comunidad `@tec.mx`** donde los estudiantes:

- **Comparten viajes** hacia y desde el campus.
- Acumulan **horas de servicio social** por hacerlo.
- Reducen su **huella de carbono** de forma medible.

Una sola idea: **compartir el camino = generar impacto.**

---

# Cómo funciona (en 5 pasos)

1. **Entras** con tu correo `@tec.mx` (y solo con ese).
2. **Te registras**: documentos, vehículo y perfil.
3. **Publicas o buscas** viaje (como conductor o pasajero).
4. **Haces match** con alguien cercano y coordinan por chat.
5. **Cierras el viaje** con evidencia → se acreditan tus horas.

---

# Exclusividad y confianza

- **Acceso solo con `@tec.mx`** — nadie externo entra.
- Login institucional con **Google (dominio del Tec)**.
- Cada registro incluye **licencia, placas y datos del coche**.
- Un **administrador valida** cada registro antes de activarlo.

Comunidad cerrada = más seguridad y confianza entre estudiantes.

---

# Mapa y regla de proximidad

El chat y el mapa **están bloqueados por defecto**. Se desbloquean solo entre
personas que de verdad se quedan de paso:

- **≤ 500 m** entre el pasajero y la ruta del conductor, **o**
- **≤ 5 min** de desvío para recogerlo.

> Protege la privacidad y evita contactos irrelevantes: solo ves a quien te sirve.

---

# "El Vaso" y la regla 50 / 50

Las horas se visualizan como un **vaso graduado** con metas de **60, 120 y 180 h**.

Para acreditar, tu tiempo debe estar **equilibrado**:

- **50% como Pasajero** + **50% como Conductor**.
- Ej. meta 60 h → **30 h pasajero + 30 h conductor**.
- El excedente como conductor queda **pendiente** hasta equilibrar.

Premia la reciprocidad: a veces llevas, a veces te llevan.

---

# Bonificación por llevar a más personas

Como conductor, **mientras más pasajeros lleves, más cuenta cada viaje**
(puntos hacia tu cuota de conductor):

| Meta | 1 pax | 2 pax | 3 pax | 4 pax |
|------|------:|------:|------:|------:|
| 60 h | 30 | 60 | 60 | 90 |
| 120 h | 60 | 90 | 120 | 180 |
| 180 h | 90 | 120 | 180 | 180 |

> Más gente en el coche = más impacto = más crédito. Tope de **4 pasajeros**.

---

# Evidencia del viaje

Al cerrar un viaje:

1. **"Pasajero recogido"** → registra la hora exacta.
2. **Foto en vivo** dentro del coche (cámara real, **sin galería**).
3. La evidencia queda **"en revisión del administrador"**.

El **admin valida** la foto. Solo entonces se actualizan el Vaso y el impacto.

*Próximo paso: apoyo automático para verificar caras y credenciales en la foto.*

---

# Impacto ambiental

Cada viaje validado calcula el **CO₂ ahorrado**:

**km × pasajeros × 0.21 kg CO₂**

- Se muestra en kilogramos ahorrados.
- Se traduce a equivalencias (árboles/año, km compartidos).
- Solo cuentan viajes **aprobados** por el administrador.

Un número real y verificable del bien que genera la comunidad.

---

# El piloto: qué queremos medir

- ¿Los estudiantes **adoptan** el flujo (publicar, hacer match, cerrar viaje)?
- ¿La regla de **proximidad** da matches útiles?
- ¿La regla **50/50** se siente justa y alcanzable?
- ¿La **evidencia por foto** es suficiente para acreditar con confianza?
- Fricciones, bugs y sugerencias → canal de **feedback** dentro de la app.

---

# Próximos pasos

- Conectar base de datos real (**Supabase**) y publicar en **Vercel**.
- **Google Auth** con candado estricto `@tec.mx`.
- **Rutas y distancia en vivo** en el mapa + "Cómo llegar".
- Apoyo automático para **validar las fotos** de evidencia.
- Cerrar el ciclo con **Servicio Social** para la acreditación oficial.

### ¡Gracias! · Aventón 🚗💙
