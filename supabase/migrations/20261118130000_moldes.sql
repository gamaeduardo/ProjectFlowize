-- Flowize — Fase 3: molde e logo do cliente.
--
-- Rode no SQL Editor do Supabase depois das migrations anteriores.
--
-- O molde é o preset de estrutura + tema + pack de arte (catálogo em
-- moldes.json, na raiz do repositório). O logo é opcional: sem ele, o
-- cardápio usa as iniciais do nome.

alter table public.clients add column if not exists molde text;
alter table public.clients add column if not exists logo text;

comment on column public.clients.molde is
  'Slug do molde em moldes.json. Vazio usa o desenho padrão do pacote.';
comment on column public.clients.logo is
  'URL da logo enviada pelo painel. Vazio usa as iniciais do nome.';
