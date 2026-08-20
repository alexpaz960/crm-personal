-- ============================================================
--  CRM personal — esquema de base de datos
--  Pégalo entero en Supabase → SQL Editor → Run.
--  Se puede volver a ejecutar sin romper nada.
-- ============================================================

-- ---------- Tablas ----------

create table if not exists procesos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  titulo      text not null,
  area_id     text not null default 'personal',
  tipo        text not null default 'hitos',      -- 'hitos' | 'racha'
  objetivo    int  not null default 30,           -- solo para tipo 'racha'
  siguiente_paso text not null default '',
  orden       int  not null default 0,
  creado_el   timestamptz not null default now()
);

create table if not exists hitos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  proceso_id  uuid not null references procesos(id) on delete cascade,
  label       text not null,
  done        boolean not null default false,
  orden       int  not null default 0
);

create table if not exists registros_racha (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  proceso_id  uuid not null references procesos(id) on delete cascade,
  fecha       date not null,
  unique (proceso_id, fecha)
);

create table if not exists items (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  titulo      text not null,
  area_id     text not null default 'personal',
  estado      text not null default 'pendiente',  -- pendiente | curso | esperando | hecha
  bucket      text not null default 'backlog',    -- hoy | semana | backlog
  hecha_el    date,
  creado_el   timestamptz not null default now()
);

create table if not exists subtareas (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  item_id     uuid not null references items(id) on delete cascade,
  titulo      text not null,
  done        boolean not null default false,
  orden       int  not null default 0
);

create table if not exists conteos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  proceso_id  uuid not null references procesos(id) on delete cascade,
  fecha       date not null,
  valor       int  not null default 0,
  unique (proceso_id, fecha)
);

create table if not exists tests (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  proceso_id  uuid not null references procesos(id) on delete cascade,
  fecha       date not null,
  aprobado    boolean not null default false,
  creado_el   timestamptz not null default now()
);

create index if not exists idx_items_user on items(user_id);
create index if not exists idx_subtareas_item on subtareas(item_id);
create index if not exists idx_hitos_proceso on hitos(proceso_id);
create index if not exists idx_registros_proceso on registros_racha(proceso_id);
create index if not exists idx_conteos_proceso on conteos(proceso_id);
create index if not exists idx_tests_proceso on tests(proceso_id);

-- ---------- Seguridad: cada usuario solo ve lo suyo ----------

alter table procesos        enable row level security;
alter table hitos           enable row level security;
alter table registros_racha enable row level security;
alter table items           enable row level security;
alter table subtareas       enable row level security;
alter table conteos         enable row level security;
alter table tests           enable row level security;

do $$
declare t text;
begin
  foreach t in array array['procesos','hitos','registros_racha','items','subtareas','conteos','tests'] loop
    execute format('drop policy if exists "solo lo mio" on %I', t);
    execute format(
      'create policy "solo lo mio" on %I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;

-- ---------- Procesos iniciales al crear la cuenta ----------

create or replace function public.sembrar_procesos()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare p1 uuid; p3 uuid;
begin
  insert into procesos (user_id, titulo, area_id, tipo, siguiente_paso, orden)
  values (new.id, 'Salud dental', 'salud', 'hitos',
          'Buscar dentista en el cuadro médico de Sanitas', 0)
  returning id into p1;

  insert into hitos (user_id, proceso_id, label, orden) values
    (new.id, p1, 'Buscar dentista en el cuadro de Sanitas', 0),
    (new.id, p1, 'Llamar y pedir cita', 1),
    (new.id, p1, 'Ir a la revisión', 2);

  insert into procesos (user_id, titulo, area_id, tipo, objetivo, siguiente_paso, orden)
  values (new.id, 'Tabaco', 'salud', 'contador', 0,
          '', 1);

  insert into procesos (user_id, titulo, area_id, tipo, siguiente_paso, orden)
  values (new.id, 'Carnet de conducir', 'personal', 'tests',
          'Llamar a dos autoescuelas de Vilagarcía', 2)
  returning id into p3;

  insert into hitos (user_id, proceso_id, label, orden) values
    (new.id, p3, 'Matricularme en autoescuela', 0),
    (new.id, p3, 'Aprobar el teórico', 1),
    (new.id, p3, 'Clases prácticas', 2),
    (new.id, p3, 'Examen práctico', 3);

  return new;
end $$;

drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.sembrar_procesos();
