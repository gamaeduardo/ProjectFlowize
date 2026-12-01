-- Fase 4A: features do Completo
-- splash, banners (até 3) e faixa promocional. A foto da categoria fica dentro
-- do JSONB `categorias`, então não precisa de coluna própria.

alter table public.clients add column if not exists splash boolean not null default true;
alter table public.clients add column if not exists banners jsonb not null default '[]'::jsonb;
alter table public.clients add column if not exists faixa text;

comment on column public.clients.splash is
  'Abertura curta ao carregar o cardápio. Só vale no Completo; padrão true.';
comment on column public.clients.banners is
  'Lista de até 3 banners estáticos (titulo, texto, foto, link). Sem autoplay.';
comment on column public.clients.faixa is
  'Faixa promocional em texto no topo do cardápio.';
