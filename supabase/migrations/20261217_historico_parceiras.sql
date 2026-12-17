-- Histórico de tudo o que a equipe insere, altera ou exclui (Panorama e Rotina e IA)
-- Nada existente é alterado: só cria a tabela de histórico, os gatilhos e a função de salvar relato.

create table if not exists public.ep_historico (
  id bigint generated always as identity primary key,
  tabela text not null,
  operacao text not null,          -- INSERT, UPDATE ou DELETE
  registro_id text,
  antes jsonb,
  depois jsonb,
  usuario uuid default auth.uid(),
  em timestamptz not null default now()
);
create index if not exists ep_historico_tabela_idx on public.ep_historico(tabela, registro_id);
alter table public.ep_historico enable row level security;
drop policy if exists ep_historico_ler on public.ep_historico;
create policy ep_historico_ler on public.ep_historico for select to authenticated using (public.ep_eh_supervisao());
-- sem política de gravação: só os gatilhos abaixo escrevem aqui; ninguém altera nem apaga o histórico pela tela

create or replace function public.ep_registrar_historico()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and to_jsonb(old) = to_jsonb(new) then
    return new;  -- nada mudou: não registra
  end if;
  insert into public.ep_historico(tabela, operacao, registro_id, antes, depois)
  values (tg_table_name, tg_op,
          coalesce((to_jsonb(new)->>'id'), (to_jsonb(old)->>'id'), (to_jsonb(new)->>'livraria'), (to_jsonb(old)->>'livraria'), (to_jsonb(new)->>'trimestre'), (to_jsonb(old)->>'trimestre')),
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['panorama_livrarias_status','panorama_metas','panorama_semana',
                           'ep_tarefas_catalogo','ep_relatos','ep_relato_itens','ep_inovacoes','ep_dificuldades','ep_artefatos']
  loop
    execute format('drop trigger if exists ep_historico_trg on public.%I', t);
    execute format('create trigger ep_historico_trg after insert or update or delete on public.%I for each row execute function public.ep_registrar_historico()', t);
  end loop;
end $$;

-- Salvar o relato do dia de uma vez só: ou grava tudo, ou não grava nada
create or replace function public.ep_salvar_relato(p_usuario uuid, p_data date, p_obs text, p_itens jsonb)
returns bigint language plpgsql security invoker set search_path = '' as $$
declare v_id bigint;
begin
  insert into public.ep_relatos(usuario_id, data, observacoes)
  values (p_usuario, p_data, nullif(p_obs, ''))
  on conflict (usuario_id, data) do update set observacoes = excluded.observacoes
  returning id into v_id;
  delete from public.ep_relato_itens where relato_id = v_id;
  insert into public.ep_relato_itens(relato_id, tarefa_id, tarefa_texto, minutos, nivel, pc, ferramenta, tokens, nota)
  select v_id, nullif(x->>'tarefa_id','')::bigint, x->>'tarefa_texto', nullif(x->>'minutos','')::int,
         coalesce(nullif(x->>'nivel',''),'n'), nullif(x->>'pc','')::int, nullif(x->>'ferramenta',''),
         nullif(x->>'tokens','')::bigint, nullif(x->>'nota','')
  from jsonb_array_elements(coalesce(p_itens, '[]'::jsonb)) x;
  return v_id;
end $$;
grant execute on function public.ep_salvar_relato(uuid, date, text, jsonb) to authenticated;
