-- ════════════════════════════════════════════════════════════════
-- Panorama · Editoras Parceiras — tabelas novas (nada existente é alterado)
-- ════════════════════════════════════════════════════════════════

-- Quem é da equipe de Editoras Parceiras (ou admin/gerente)
create or replace function public.panorama_equipe_autorizada()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.usuarios u where u.id = auth.uid()
    and u.perfil in ('administrador','gerente','supervisor_parceiras','analista_parceiras','estagiario_parceiras'));
$$;
revoke all on function public.panorama_equipe_autorizada() from public;
grant execute on function public.panorama_equipe_autorizada() to authenticated;

-- 1) Cada sincronização com o portal (histórico guardado)
create table if not exists public.panorama_vendas (
  id bigint generated always as identity primary key,
  base date not null,                 -- vendas até esta data
  ed integer not null,                -- editoras: trimestre atual até a base
  ed_ant integer not null,            -- editoras: mesmo período do ano anterior
  lv integer not null,                -- livrarias: trimestre atual até a base
  lv_ant integer not null,            -- livrarias: mesmo período do ano anterior
  origem text not null default 'rotina',
  criado_em timestamptz not null default now()
);

-- 2) Vendas por livraria de cada sincronização
create table if not exists public.panorama_livrarias_vendas (
  id bigint generated always as identity primary key,
  sincronizacao_id bigint not null references public.panorama_vendas(id) on delete cascade,
  livraria text not null,
  atual integer not null default 0,
  anterior integer not null default 0
);
create index if not exists panorama_livrarias_vendas_sinc_idx on public.panorama_livrarias_vendas(sincronizacao_id);

-- 3) Situação de cada livraria (editável pela equipe)
create table if not exists public.panorama_livrarias_status (
  livraria text primary key,
  status text not null check (status in ('F','A','C','X')),  -- F funcionando · A em avaliação para fechar · C fechamento confirmado · X fechada
  atualizado_por uuid references public.usuarios(id),
  atualizado_em timestamptz not null default now()
);

-- 4) Metas por trimestre (editáveis)
create table if not exists public.panorama_metas (
  trimestre text primary key,          -- ex.: 2026-T4
  meta_ed integer not null,
  meta_lv integer not null,
  ed_ant_tri integer,                  -- editoras: trimestre do ano anterior completo
  atualizado_em timestamptz not null default now()
);

-- 5) Semana: casos para discutir e acontecimentos
create table if not exists public.panorama_semana (
  id bigint generated always as identity primary key,
  tipo text not null check (tipo in ('caso','evento')),
  titulo text not null,
  det text,
  data date not null default current_date,
  feito boolean not null default false,
  criado_por uuid references public.usuarios(id) default auth.uid(),
  criado_em timestamptz not null default now()
);

-- 6) Pedidos de atualização fora do horário
create table if not exists public.panorama_pedidos_atualizacao (
  id bigint generated always as identity primary key,
  pedido_por uuid references public.usuarios(id) default auth.uid(),
  pedido_em timestamptz not null default now(),
  status text not null default 'pendente' check (status in ('pendente','feito','falhou')),
  concluido_em timestamptz,
  mensagem text
);

-- Segurança: só a equipe de Editoras Parceiras (e admin/gerente) lê e grava
alter table public.panorama_vendas enable row level security;
alter table public.panorama_livrarias_vendas enable row level security;
alter table public.panorama_livrarias_status enable row level security;
alter table public.panorama_metas enable row level security;
alter table public.panorama_semana enable row level security;
alter table public.panorama_pedidos_atualizacao enable row level security;

drop policy if exists panorama_vendas_ler on public.panorama_vendas;
create policy panorama_vendas_ler on public.panorama_vendas for select to authenticated using (public.panorama_equipe_autorizada());
drop policy if exists panorama_livrarias_vendas_ler on public.panorama_livrarias_vendas;
create policy panorama_livrarias_vendas_ler on public.panorama_livrarias_vendas for select to authenticated using (public.panorama_equipe_autorizada());

drop policy if exists panorama_livrarias_status_equipe on public.panorama_livrarias_status;
create policy panorama_livrarias_status_equipe on public.panorama_livrarias_status for all to authenticated
  using (public.panorama_equipe_autorizada()) with check (public.panorama_equipe_autorizada());
drop policy if exists panorama_metas_equipe on public.panorama_metas;
create policy panorama_metas_equipe on public.panorama_metas for all to authenticated
  using (public.panorama_equipe_autorizada()) with check (public.panorama_equipe_autorizada());
drop policy if exists panorama_semana_equipe on public.panorama_semana;
create policy panorama_semana_equipe on public.panorama_semana for all to authenticated
  using (public.panorama_equipe_autorizada()) with check (public.panorama_equipe_autorizada());
drop policy if exists panorama_pedidos_ler on public.panorama_pedidos_atualizacao;
create policy panorama_pedidos_ler on public.panorama_pedidos_atualizacao for select to authenticated using (public.panorama_equipe_autorizada());
drop policy if exists panorama_pedidos_criar on public.panorama_pedidos_atualizacao;
create policy panorama_pedidos_criar on public.panorama_pedidos_atualizacao for insert to authenticated with check (public.panorama_equipe_autorizada());

-- Gravação da sincronização (usada pela rotina automática, com o login da supervisão)
-- Recebe: {"base":"2026-12-16","ed":..,"ed_ant":..,"lv":..,"lv_ant":..,"livrarias":[["Nome",atual,anterior],...]}
create or replace function public.panorama_registrar_sincronizacao(p jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_id bigint; v_soma integer;
begin
  if not exists (select 1 from public.usuarios u where u.id = auth.uid()
                 and u.perfil in ('administrador','supervisor_parceiras')) then
    raise exception 'Sem permissão para registrar sincronização';
  end if;
  select coalesce(sum((x->>1)::int),0) into v_soma from jsonb_array_elements(p->'livrarias') x;
  if v_soma <> (p->>'lv')::int then
    raise exception 'Soma das livrarias (%) diferente do total (%)', v_soma, p->>'lv';
  end if;
  insert into public.panorama_vendas(base, ed, ed_ant, lv, lv_ant, origem)
  values ((p->>'base')::date, (p->>'ed')::int, (p->>'ed_ant')::int, (p->>'lv')::int, (p->>'lv_ant')::int, coalesce(p->>'origem','rotina'))
  returning id into v_id;
  insert into public.panorama_livrarias_vendas(sincronizacao_id, livraria, atual, anterior)
  select v_id, x->>0, (x->>1)::int, (x->>2)::int from jsonb_array_elements(p->'livrarias') x;
  update public.panorama_pedidos_atualizacao set status = 'feito', concluido_em = now()
   where status = 'pendente';
  return v_id;
end $$;
revoke all on function public.panorama_registrar_sincronizacao(jsonb) from public;
grant execute on function public.panorama_registrar_sincronizacao(jsonb) to authenticated;

-- Registro de falha num pedido (a rotina avisa quando não conseguiu)
create or replace function public.panorama_pedido_falhou(p_mensagem text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.usuarios u where u.id = auth.uid()
                 and u.perfil in ('administrador','supervisor_parceiras')) then
    raise exception 'Sem permissão';
  end if;
  update public.panorama_pedidos_atualizacao set status = 'falhou', concluido_em = now(), mensagem = p_mensagem
   where status = 'pendente';
end $$;
revoke all on function public.panorama_pedido_falhou(text) from public;
grant execute on function public.panorama_pedido_falhou(text) to authenticated;

-- Carga inicial: metas do 4º tri 2026 (iguais às atuais)
insert into public.panorama_metas(trimestre, meta_ed, meta_lv, ed_ant_tri)
values ('2026-T4', 46484, 7496, 46484)
on conflict (trimestre) do nothing;

-- Carga inicial: situação das livrarias que não estão "funcionando"
-- (as que não aparecem aqui contam como funcionando se venderam no trimestre)
insert into public.panorama_livrarias_status(livraria, status) values
  ('Editora Para Que Ele Reine','A'),
  ('Livraria Ricardo Pio','C'),
  ('Editora Livros Vivos','X'), ('Editora New Naipe','X'), ('Editora Projeto Escolhas','X'),
  ('Editora Fidèle','X'), ('Liberdade Livraria','X'), ('Livraria A Mulher Forte','X'),
  ('Livraria Café Brasil','X'), ('Livraria Cedro','X'), ('Livraria Contra Errores','X'),
  ('Livraria PHVox','X'), ('Livraria Santa Cruz','X'), ('Livraria UBIQ!','X'),
  ('Loja Pilgrim','X'), ('Loja Super Prumo','X'), ('Versal Editores','X')
on conflict (livraria) do nothing;
