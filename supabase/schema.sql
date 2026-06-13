-- ============================================================
-- HABIT TRACKER — Esquema Supabase (PostgreSQL)
-- Ejecutar UNA SOLA VEZ en: Supabase → SQL Editor → Run
-- ============================================================

-- Extensión para UUIDs
create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- USUARIOS  (sin login: solo selección de perfil)
-- ------------------------------------------------------------
create table if not exists public.usuarios (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null,
  avatar      text,
  color       text not null default '#22c55e',
  created_at  timestamptz not null default now()
);

-- ------------------------------------------------------------
-- HABITOS
-- ------------------------------------------------------------
create table if not exists public.habitos (
  id          uuid primary key default gen_random_uuid(),
  usuario_id  uuid not null references public.usuarios(id) on delete cascade,
  nombre      text not null,
  categoria   text not null default 'Personal',
  descripcion text default '',
  color       text not null default '#22c55e',
  orden       int  not null default 0,
  activo      boolean not null default true,
  created_at  timestamptz not null default now()
);
create index if not exists idx_habitos_usuario on public.habitos(usuario_id);

-- ------------------------------------------------------------
-- REGISTROS DE HABITOS  (estado por día)
-- estado: 'completado' | 'parcial'  (pendiente = sin fila)
-- ------------------------------------------------------------
create table if not exists public.registros_habitos (
  id          uuid primary key default gen_random_uuid(),
  habito_id   uuid not null references public.habitos(id) on delete cascade,
  usuario_id  uuid not null references public.usuarios(id) on delete cascade,
  fecha       date not null,
  estado      text not null default 'completado'
              check (estado in ('completado','parcial','pendiente')),
  created_at  timestamptz not null default now(),
  unique (habito_id, fecha)
);
create index if not exists idx_registros_usuario_fecha on public.registros_habitos(usuario_id, fecha);
create index if not exists idx_registros_habito on public.registros_habitos(habito_id);

-- ------------------------------------------------------------
-- NOTAS DIARIAS  (diario personal)
-- ------------------------------------------------------------
create table if not exists public.notas_diarias (
  id          uuid primary key default gen_random_uuid(),
  usuario_id  uuid not null references public.usuarios(id) on delete cascade,
  fecha       date not null,
  bien        text default '',
  mal         text default '',
  aprendi     text default '',
  mejorar     text default '',
  libre       text default '',
  created_at  timestamptz not null default now(),
  unique (usuario_id, fecha)
);
create index if not exists idx_notas_usuario on public.notas_diarias(usuario_id);

-- ------------------------------------------------------------
-- FRASES  (opcional: la app trae 200+ embebidas en JS)
-- ------------------------------------------------------------
create table if not exists public.frases (
  id          uuid primary key default gen_random_uuid(),
  texto       text not null,
  autor       text default 'Anónimo',
  categoria   text default 'motivacion'
);

-- ------------------------------------------------------------
-- ESTADISTICAS  (snapshot diario por usuario; lo mantiene un trigger)
-- ------------------------------------------------------------
create table if not exists public.estadisticas (
  id           uuid primary key default gen_random_uuid(),
  usuario_id   uuid not null references public.usuarios(id) on delete cascade,
  fecha        date not null,
  total        int  not null default 0,
  completados  int  not null default 0,
  parciales    int  not null default 0,
  porcentaje   int  not null default 0,
  unique (usuario_id, fecha)
);
create index if not exists idx_estadisticas_usuario on public.estadisticas(usuario_id, fecha);

-- ------------------------------------------------------------
-- CONFIGURACION  (clave/valor por usuario)
-- ------------------------------------------------------------
create table if not exists public.configuracion (
  id          uuid primary key default gen_random_uuid(),
  usuario_id  uuid not null references public.usuarios(id) on delete cascade,
  clave       text not null,
  valor       jsonb,
  unique (usuario_id, clave)
);

-- ============================================================
-- TRIGGER: recalcular estadisticas al cambiar registros
-- ============================================================
create or replace function public.recalc_estadisticas()
returns trigger language plpgsql as $$
declare
  v_usuario uuid;
  v_fecha   date;
  v_total   int;
  v_comp    int;
  v_parc    int;
  v_pct     int;
begin
  v_usuario := coalesce(new.usuario_id, old.usuario_id);
  v_fecha   := coalesce(new.fecha, old.fecha);

  select count(*) into v_total
    from public.habitos where usuario_id = v_usuario and activo = true;

  select
    count(*) filter (where estado = 'completado'),
    count(*) filter (where estado = 'parcial')
    into v_comp, v_parc
    from public.registros_habitos
    where usuario_id = v_usuario and fecha = v_fecha;

  if v_total > 0 then
    v_pct := round(((v_comp + v_parc * 0.5) / v_total) * 100);
  else
    v_pct := 0;
  end if;

  insert into public.estadisticas (usuario_id, fecha, total, completados, parciales, porcentaje)
  values (v_usuario, v_fecha, v_total, v_comp, v_parc, v_pct)
  on conflict (usuario_id, fecha)
  do update set total = excluded.total, completados = excluded.completados,
                parciales = excluded.parciales, porcentaje = excluded.porcentaje;

  return null;
end; $$;

drop trigger if exists trg_recalc_estadisticas on public.registros_habitos;
create trigger trg_recalc_estadisticas
  after insert or update or delete on public.registros_habitos
  for each row execute function public.recalc_estadisticas();

-- ============================================================
-- RLS  (Row Level Security)
-- App privada de pocos usuarios sin login: se permite acceso
-- completo con la anon key. Si más adelante agregás auth,
-- reemplazá estas políticas por unas basadas en auth.uid().
-- ============================================================
alter table public.usuarios          enable row level security;
alter table public.habitos           enable row level security;
alter table public.registros_habitos enable row level security;
alter table public.notas_diarias     enable row level security;
alter table public.frases            enable row level security;
alter table public.estadisticas      enable row level security;
alter table public.configuracion     enable row level security;

do $$
declare t text;
begin
  foreach t in array array['usuarios','habitos','registros_habitos','notas_diarias','frases','estadisticas','configuracion']
  loop
    execute format('drop policy if exists "anon_all" on public.%I;', t);
    execute format('create policy "anon_all" on public.%I for all to anon using (true) with check (true);', t);
  end loop;
end $$;

-- ============================================================
-- SEED: usuarios + hábitos de Mateo
-- (La app también siembra estos datos sola si la tabla está vacía)
-- ============================================================
insert into public.usuarios (nombre, color)
select 'Mateo', '#22c55e'
where not exists (select 1 from public.usuarios where nombre = 'Mateo');

insert into public.usuarios (nombre, color)
select 'Santi Stalla', '#38bdf8'
where not exists (select 1 from public.usuarios where nombre = 'Santi Stalla');

insert into public.habitos (usuario_id, nombre, categoria, color, orden)
select u.id, h.nombre, h.categoria, h.color, h.orden
from public.usuarios u
cross join (values
  ('Hacer la cama','Personal','#60a5fa',0),
  ('Tomar botella de agua 2.25 L','Salud','#38bdf8',1),
  ('Skincare','Personal','#e879f9',2),
  ('4 comidas','Salud','#22c55e',3),
  ('Creatina','Salud','#34d399',4),
  ('Darle de comer a los perros','Personal','#fbbf24',5),
  ('Lectura','Estudio','#a78bfa',6),
  ('Escritura','Personal','#60a5fa',7),
  ('Fútbol','Deporte','#f97316',8),
  ('Físico','Deporte','#fb7185',9),
  ('Estudiar mínimo 15 minutos','Estudio','#a78bfa',10),
  ('Aprender habilidad nueva (15 min)','Estudio','#2dd4bf',11),
  ('Llamar al abuelo','Relaciones','#fb7185',12),
  ('Trabajar en Tu Negocio En Las Redes','Trabajo','#fbbf24',13)
) as h(nombre, categoria, color, orden)
where u.nombre = 'Mateo'
  and not exists (select 1 from public.habitos hh where hh.usuario_id = u.id);

-- Listo ✅
