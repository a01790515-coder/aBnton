-- =============================================================================
-- Aventón · Género y preferencia de viajar con el mismo género.
-- Ejecutar DESPUÉS de 0003_storage_and_rpc.sql.
-- =============================================================================

do $$ begin
  create type gender_t as enum ('female','male','nonbinary','undisclosed');
exception when duplicate_object then null; end $$;

alter table public.profiles
  add column if not exists gender gender_t not null default 'undisclosed',
  add column if not exists same_gender_only boolean not null default false,
  add column if not exists privacy_accepted_at timestamptz;

-- Nota: el filtrado por género se aplica en la app (mapa/match). Si más adelante
-- se quiere forzar en la base, se puede añadir en las políticas RLS o en vistas.
