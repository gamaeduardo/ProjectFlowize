-- Flowize — modos da taxa de entrega.
--
-- Rode no SQL Editor do Supabase depois das migrations anteriores.
--
--   desativado = o cardápio não calcula; o atendente combina pelo endereço/CEP
--   fixo       = usa o valor da coluna `taxa`
--   por_km     = calcula distância loja ↔ cliente e multiplica por `taxa_km`
--
-- A migration é idempotente: o backfill só alcança registros ainda sem modo.

alter table public.clients add column if not exists taxa_modo text;

-- Registros antigos: quem já cobrava um valor fixo continua no modo `fixo`;
-- os demais passam a combinar a entrega no atendimento.
update public.clients
   set taxa_modo = case when coalesce(taxa, 0) > 0 then 'fixo' else 'desativado' end
 where taxa_modo is null;

alter table public.clients alter column taxa_modo set default 'desativado';
alter table public.clients alter column taxa_modo set not null;

alter table public.clients
  add column if not exists taxa_km numeric(10, 2) not null default 0;

alter table public.clients drop constraint if exists clients_taxa_modo_check;
alter table public.clients
  add constraint clients_taxa_modo_check
  check (taxa_modo in ('desativado', 'fixo', 'por_km'));

alter table public.clients drop constraint if exists clients_taxa_km_check;
alter table public.clients
  add constraint clients_taxa_km_check
  check (taxa_km >= 0);

comment on column public.clients.taxa_modo is
  'Como a entrega é cobrada: desativado (combinar no atendimento), fixo (coluna taxa) ou por_km (distância × taxa_km).';
comment on column public.clients.taxa_km is
  'Valor cobrado por quilômetro no modo por_km.';
