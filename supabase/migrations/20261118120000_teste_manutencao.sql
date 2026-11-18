-- Flowize — Fase 6: status `dev`, teste com prazo, manutenção e contadores de pedido.
--
-- Rode no SQL Editor do Supabase depois das migrations anteriores.
--
-- Regras:
--   dev     = exemplo interno, cardápio normal, noindex, não conta visita
--   teste   = prospect em negociação, sempre Simples, conta visita e pedidos
--   ativo   = cliente
--   inativo = desligado
--   manutencao é booleano: um cliente ativo pode pausar sem sair da cobrança.

-- ---------------------------------------------------------------------------
-- 1. status ganha `dev`
-- ---------------------------------------------------------------------------
alter table public.clients drop constraint if exists clients_status_check;
alter table public.clients
  add constraint clients_status_check
  check (status in ('dev', 'teste', 'ativo', 'inativo'));

-- ---------------------------------------------------------------------------
-- 2. prazo do teste e manutenção
-- ---------------------------------------------------------------------------
alter table public.clients add column if not exists teste_ate date;
alter table public.clients
  add column if not exists manutencao boolean not null default false;

comment on column public.clients.teste_ate is
  'Fim do teste de 15 dias. Depois de teste_ate + 7 dias o cardápio cai na página de manutenção. Preservado após a conversão para medir taxa de conversão.';
comment on column public.clients.manutencao is
  'Pausa o cardápio com uma página amigável, sem mudar o status nem parar a cobrança.';

create index if not exists clients_teste_ate_idx
  on public.clients (teste_ate)
  where status = 'teste';

-- ---------------------------------------------------------------------------
-- 3. contadores de pedido por dia (o painel não lê a API do Umami)
-- ---------------------------------------------------------------------------
alter table public.pageviews
  add column if not exists pedidos_iniciados integer not null default 0
  check (pedidos_iniciados >= 0);
alter table public.pageviews
  add column if not exists pedidos_enviados integer not null default 0
  check (pedidos_enviados >= 0);

comment on column public.pageviews.pedidos_iniciados is
  'Cliques em "fazer pedido" no cardápio. Contagem anônima, agregada por dia.';
comment on column public.pageviews.pedidos_enviados is
  'Cliques no envio para o WhatsApp. Contagem anônima, agregada por dia.';

-- ---------------------------------------------------------------------------
-- 4. visita ignora exemplos e manutenção
-- ---------------------------------------------------------------------------
create or replace function public.registrar_visita(p_slug text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_client_id uuid;
  v_dia date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select id into v_client_id
    from public.clients
   where slug = p_slug
     and status in ('teste', 'ativo')
     and manutencao = false
   limit 1;

  if v_client_id is null then
    return;
  end if;

  insert into public.pageviews (client_id, dia, visitas)
  values (v_client_id, v_dia, 1)
  on conflict (client_id, dia)
  do update set visitas = public.pageviews.visitas + 1;
end;
$$;

revoke all on function public.registrar_visita(text) from public;
grant execute on function public.registrar_visita(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. pedidos iniciados e enviados
-- ---------------------------------------------------------------------------
create or replace function public.registrar_pedido(p_slug text, p_tipo text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_client_id uuid;
  v_dia date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if p_tipo not in ('iniciado', 'enviado') then
    return;
  end if;

  select id into v_client_id
    from public.clients
   where slug = p_slug
     and status in ('teste', 'ativo')
     and manutencao = false
   limit 1;

  if v_client_id is null then
    return;
  end if;

  insert into public.pageviews (client_id, dia, pedidos_iniciados, pedidos_enviados)
  values (
    v_client_id,
    v_dia,
    case when p_tipo = 'iniciado' then 1 else 0 end,
    case when p_tipo = 'enviado' then 1 else 0 end
  )
  on conflict (client_id, dia)
  do update set
    pedidos_iniciados = public.pageviews.pedidos_iniciados
      + case when p_tipo = 'iniciado' then 1 else 0 end,
    pedidos_enviados = public.pageviews.pedidos_enviados
      + case when p_tipo = 'enviado' then 1 else 0 end;
end;
$$;

revoke all on function public.registrar_pedido(text, text) from public;
grant execute on function public.registrar_pedido(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 6. backfill: os dois cardápios de demonstração viram exemplos
-- ---------------------------------------------------------------------------
update public.clients
   set status = 'dev'
 where slug in ('lanchonete-da-ana', 'pizzaria-do-joao')
   and status <> 'dev';
