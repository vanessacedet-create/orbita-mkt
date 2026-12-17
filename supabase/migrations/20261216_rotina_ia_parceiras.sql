-- Rotina e IA · Editoras Parceiras — tabelas novas (nada existente é alterado)

create or replace function public.ep_eh_supervisao()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.usuarios u where u.id = auth.uid()
    and u.perfil in ('administrador','gerente','supervisor_parceiras'));
$$;
revoke all on function public.ep_eh_supervisao() from public;
grant execute on function public.ep_eh_supervisao() to authenticated;

-- Minhas tarefas (catálogo de cada pessoa)
create table if not exists public.ep_tarefas_catalogo (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references public.usuarios(id) default auth.uid(),
  titulo text not null,
  familia text,
  frequencia text,
  nivel text not null default 'n' check (nivel in ('n','i','a')),
  pc integer check (pc between 0 and 100),
  ferramenta text,
  falta text,
  ideia text,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Relato do dia
create table if not exists public.ep_relatos (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references public.usuarios(id) default auth.uid(),
  data date not null default current_date,
  observacoes text,
  criado_em timestamptz not null default now(),
  unique (usuario_id, data)
);
create table if not exists public.ep_relato_itens (
  id bigint generated always as identity primary key,
  relato_id bigint not null references public.ep_relatos(id) on delete cascade,
  tarefa_id bigint references public.ep_tarefas_catalogo(id) on delete set null,
  tarefa_texto text not null,
  minutos integer,
  nivel text not null default 'n' check (nivel in ('n','i','a')),
  pc integer check (pc between 0 and 100),
  ferramenta text,
  tokens bigint,
  nota text
);
create index if not exists ep_relato_itens_relato_idx on public.ep_relato_itens(relato_id);

-- Inovações e dificuldades
create table if not exists public.ep_inovacoes (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references public.usuarios(id) default auth.uid(),
  titulo text not null,
  descricao text,
  beneficio text,
  status text not null default 'Ideia' check (status in ('Ideia','Em desenvolvimento','Em teste','Em uso')),
  precisa text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create table if not exists public.ep_dificuldades (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references public.usuarios(id) default auth.uid(),
  titulo text not null,
  tarefa text,
  descricao text,
  status text not null default 'aberta' check (status in ('aberta','resolvida')),
  criado_em timestamptz not null default now(),
  resolvida_em timestamptz
);

-- Artefatos e tarefas agendadas (mantido pela supervisão)
create table if not exists public.ep_artefatos (
  id bigint generated always as identity primary key,
  tipo text not null check (tipo in ('artefato','tarefa agendada')),
  nome text not null,
  objetivo text,
  link text,
  frequencia text,
  status text,
  atualizado_em timestamptz not null default now()
);

alter table public.ep_tarefas_catalogo enable row level security;
alter table public.ep_relatos enable row level security;
alter table public.ep_relato_itens enable row level security;
alter table public.ep_inovacoes enable row level security;
alter table public.ep_dificuldades enable row level security;
alter table public.ep_artefatos enable row level security;

-- Cada pessoa vê e edita só o que é dela; a supervisão vê e edita tudo
drop policy if exists ep_tarefas_catalogo_dono on public.ep_tarefas_catalogo;
create policy ep_tarefas_catalogo_dono on public.ep_tarefas_catalogo for all to authenticated
  using (usuario_id = auth.uid() or public.ep_eh_supervisao())
  with check (usuario_id = auth.uid() or public.ep_eh_supervisao());
drop policy if exists ep_relatos_dono on public.ep_relatos;
create policy ep_relatos_dono on public.ep_relatos for all to authenticated
  using (usuario_id = auth.uid() or public.ep_eh_supervisao())
  with check (usuario_id = auth.uid() or public.ep_eh_supervisao());
drop policy if exists ep_relato_itens_dono on public.ep_relato_itens;
create policy ep_relato_itens_dono on public.ep_relato_itens for all to authenticated
  using (exists (select 1 from public.ep_relatos r where r.id = relato_id and (r.usuario_id = auth.uid() or public.ep_eh_supervisao())))
  with check (exists (select 1 from public.ep_relatos r where r.id = relato_id and (r.usuario_id = auth.uid() or public.ep_eh_supervisao())));
drop policy if exists ep_inovacoes_dono on public.ep_inovacoes;
create policy ep_inovacoes_dono on public.ep_inovacoes for all to authenticated
  using (usuario_id = auth.uid() or public.ep_eh_supervisao())
  with check (usuario_id = auth.uid() or public.ep_eh_supervisao());
drop policy if exists ep_dificuldades_dono on public.ep_dificuldades;
create policy ep_dificuldades_dono on public.ep_dificuldades for all to authenticated
  using (usuario_id = auth.uid() or public.ep_eh_supervisao())
  with check (usuario_id = auth.uid() or public.ep_eh_supervisao());
drop policy if exists ep_artefatos_ler on public.ep_artefatos;
create policy ep_artefatos_ler on public.ep_artefatos for select to authenticated using (public.panorama_equipe_autorizada());
drop policy if exists ep_artefatos_editar on public.ep_artefatos;
create policy ep_artefatos_editar on public.ep_artefatos for all to authenticated
  using (public.ep_eh_supervisao()) with check (public.ep_eh_supervisao());
