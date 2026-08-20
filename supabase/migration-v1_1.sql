-- ============================================================
--  CRM — migración a la V1.1
--  Añade el contador de tabaco y el registro de tests del carnet.
--  Pégalo entero en Supabase → SQL Editor → Run.
--  Es aditivo: no borra nada de lo que ya tienes.
-- ============================================================

-- Conteo diario (tabaco): una fila por día con la cantidad.
create table if not exists conteos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  proceso_id  uuid not null references procesos(id) on delete cascade,
  fecha       date not null,
  valor       int  not null default 0,
  unique (proceso_id, fecha)
);

-- Tests del carnet: una fila por test, con su resultado.
create table if not exists tests (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  proceso_id  uuid not null references procesos(id) on delete cascade,
  fecha       date not null,
  aprobado    boolean not null default false,
  creado_el   timestamptz not null default now()
);

create index if not exists idx_conteos_proceso on conteos(proceso_id);
create index if not exists idx_tests_proceso on tests(proceso_id);

alter table conteos enable row level security;
alter table tests   enable row level security;

do $$
declare t text;
begin
  foreach t in array array['conteos','tests'] loop
    execute format('drop policy if exists "solo lo mio" on %I', t);
    execute format(
      'create policy "solo lo mio" on %I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;

-- Cambiar el tipo de los procesos que ya existen.
update procesos set tipo = 'contador' where titulo like 'Tabaco%';
update procesos set tipo = 'tests'    where titulo = 'Carnet de conducir';
