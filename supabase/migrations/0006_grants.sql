-- =============================================================================
-- Aventón · GRANTs para los roles de la API (anon / authenticated).
--
-- Con las llaves nuevas de Supabase (sb_publishable_ / sb_secret_), los roles de
-- la Data API no reciben privilegios sobre las tablas por defecto. RLS ya está
-- activo y protege los datos fila por fila; estos GRANT solo permiten que las
-- políticas RLS puedan evaluarse. Sin esto, la API responde 401/42501.
--
-- Ejecutar DESPUÉS de all.sql (o de 0001..0005).
-- =============================================================================

-- Acceso al esquema
grant usage on schema public to anon, authenticated;

-- Privilegios base sobre las tablas (RLS sigue mandando qué filas se ven/escriben)
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;

-- Secuencias (para columnas serial como trip_pings.id)
grant usage, select on all sequences in schema public to anon, authenticated;

-- Que los objetos que se creen en el futuro también hereden estos privilegios
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant select on tables to anon;
alter default privileges in schema public
  grant usage, select on sequences to anon, authenticated;

-- Ejecutar funciones RPC
grant execute on all routines in schema public to anon, authenticated;
