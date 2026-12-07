-- Flowize — biblioteca de scripts de prospecção.
--
-- Rode este arquivo no SQL Editor do Supabase (ou via `supabase db push`).
-- Cada linha é um script pronto, separado por etapa da negociação e com
-- respostas, relacionadas e dicas. O painel lê e escreve só autenticado.

create table if not exists public.prospecting_scripts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 80),
  situacao text not null check (situacao in (
    'primeiro-contato',
    'qualificacao',
    'demonstracao',
    'proposta',
    'objecoes',
    'follow-up',
    'fechamento',
    'implantacao',
    'pos-venda'
  )),
  titulo text not null check (char_length(btrim(titulo)) between 3 and 120),
  objetivo text not null default '',
  quando_usar text[] not null default '{}',
  mensagem text not null check (char_length(btrim(mensagem)) >= 20),
  respostas jsonb not null default '[]'::jsonb
    check (jsonb_typeof(respostas) = 'array'),
  relacionadas text[] not null default '{}',
  dicas text[] not null default '{}',
  tags text[] not null default '{}',
  ordem integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.prospecting_scripts is
  'Biblioteca de scripts de prospecção, separada por etapa da negociação.';
comment on column public.prospecting_scripts.slug is
  'Identificador estável. As relacionadas e o JSON em massa usam este slug.';
comment on column public.prospecting_scripts.respostas is
  'Lista JSON no formato [{"pergunta": "...", "resposta": "..."}].';

create index if not exists prospecting_scripts_situacao_idx
  on public.prospecting_scripts (situacao);
create index if not exists prospecting_scripts_ordem_idx
  on public.prospecting_scripts (situacao, ordem);

drop trigger if exists prospecting_scripts_tocar_updated_at on public.prospecting_scripts;
create trigger prospecting_scripts_tocar_updated_at
  before update on public.prospecting_scripts
  for each row execute function public.tocar_updated_at();

-- ---------------------------------------------------------------------------
-- RLS: só o painel autenticado enxerga os scripts.
-- ---------------------------------------------------------------------------
alter table public.prospecting_scripts enable row level security;

drop policy if exists "admin le scripts" on public.prospecting_scripts;
drop policy if exists "admin cria scripts" on public.prospecting_scripts;
drop policy if exists "admin edita scripts" on public.prospecting_scripts;
drop policy if exists "admin remove scripts" on public.prospecting_scripts;

create policy "admin le scripts" on public.prospecting_scripts
  for select to authenticated using (true);
create policy "admin cria scripts" on public.prospecting_scripts
  for insert to authenticated with check (true);
create policy "admin edita scripts" on public.prospecting_scripts
  for update to authenticated using (true) with check (true);
create policy "admin remove scripts" on public.prospecting_scripts
  for delete to authenticated using (true);
