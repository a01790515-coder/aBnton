# Puesta en marcha real · Supabase + Google Auth (@tec.mx)

Esta guía conecta Aventón a una base de datos real. Mientras no completes estos
pasos, la app sigue funcionando en **modo prototipo** (localStorage).

---

## 1. Crear el proyecto Supabase

1. Entra a [supabase.com](https://supabase.com) → **New Project**.
2. Anota la contraseña de la base de datos (la pide una vez).
3. Cuando el proyecto esté listo, ve a **Settings → API** y copia:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public key** → `VITE_SUPABASE_ANON_KEY`
   - ⚠️ NO uses la `service_role` key en el frontend.

## 2. Crear el esquema

En el panel de Supabase → **SQL Editor** → ejecuta, en orden, el contenido de:

1. `supabase/migrations/0001_init.sql`
2. `supabase/migrations/0002_security.sql`
3. `supabase/migrations/0003_storage_and_rpc.sql`

Esto crea tablas, políticas de seguridad (RLS), el bucket `evidence`,
el candado de dominio `@tec.mx` y el motor del Vaso del lado servidor.

## 3. Configurar Google Auth (candado estricto @tec.mx)

### a) En Google Cloud Console (del **Workspace del Tec**)
1. **APIs y servicios → Pantalla de consentimiento OAuth**: tipo *Interno*
   (esto ya restringe a cuentas del Workspace del Tec).
2. **Credenciales → Crear credenciales → ID de cliente OAuth → Aplicación web**.
3. En *Orígenes autorizados de JavaScript* y *URI de redirección* agrega lo que
   te indique Supabase en el paso siguiente.
4. Copia **Client ID** y **Client Secret**.

### b) En Supabase
1. **Authentication → Providers → Google** → pega Client ID y Client Secret → Enable.
2. Copia la **Callback URL** que muestra Supabase y pégala en Google Cloud como
   URI de redirección autorizada.
3. **Authentication → URL Configuration**: pon tu Site URL (local:
   `http://localhost:5173`, producción: tu dominio de Vercel).

> El candado de dominio funciona en tres capas: (1) pantalla OAuth *Interna* del
> Workspace, (2) parámetro `hd=tec.mx` en la petición, (3) trigger en la BD que
> rechaza cualquier correo que no sea `@tec.mx`.

## 4. Variables de entorno en el proyecto

```bash
cp .env.example .env
# edita .env y pega:
# VITE_SUPABASE_URL=...
# VITE_SUPABASE_ANON_KEY=...
# VITE_USE_MOCK=false
```

Reinicia `npm run dev`. Si las llaves están, la app entra en **modo Supabase**
automáticamente (verás el botón real de Google en el login).

## 5. Crear el primer administrador

Tras iniciar sesión una vez (para que exista tu fila en `profiles`), en el
SQL Editor:

```sql
update public.profiles set is_admin = true, approval = 'approved'
where email = 'TU_CORREO@tec.mx';
```

Ese usuario ya ve el Panel de Admin y puede aprobar registros y evidencias.

## 6. Desplegar en Vercel

1. Sube el repo a GitHub.
2. En [vercel.com](https://vercel.com) → **Add New Project** → importa el repo.
3. En *Environment Variables* agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
4. Deploy. Actualiza en Supabase y Google el Site URL / redirect con el dominio
   que te dé Vercel.

---

## Cómo volver al modo prototipo
Pon `VITE_USE_MOCK=true` en `.env` (o borra las llaves). Útil para demos sin red.
