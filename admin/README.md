# Flowize — painel admin

SPA em React + Vite para gerenciar clientes e publicar o site. Roda em
`admin.flowizehub.com` e conversa com o Supabase.

## Rodar

```bash
npm ci
cp .env.example .env   # preencha URL e anon key do Supabase
npm run dev
```

Abre em `http://localhost:5174`.

### Modo demonstração

Sem `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`, o painel abre direto (sem
login) e usa os JSONs de `web/src/data/clientes` com dados no `localStorage`.
Serve para mexer na interface antes de criar o projeto no Supabase. Nada é
publicado nesse modo.

## Configurar o Supabase (uma vez)

1. Crie um projeto em [supabase.com](https://supabase.com).
2. No **SQL Editor**, rode as migrations na ordem:
   `20261114120000_init.sql`, `20261114180000_financeiro.sql`,
   `20261114200000_visitas.sql`, `20261114220000_leads.sql`,
   `20261118120000_teste_manutencao.sql`, `20261118130000_moldes.sql`,
   `20261201120000_features_completo.sql` e
   `20261207120000_scripts_prospeccao.sql`.
3. Opcional: rode `../supabase/seed.sql` para carregar os dois clientes de
   demonstração.
4. Em **Authentication → Users**, crie o usuário do painel (e-mail + senha).
5. Em **Authentication → Providers → Email**, desligue **Allow new users to
   sign up**. O painel não tem cadastro.
6. Em **Project Settings → API**, copie a **Project URL** e a **anon public
   key** para o `.env` (e para as variáveis do Cloudflare Pages).

A migration já cria:

- `clients` com validações de slug, status, pacote e WhatsApp
- `publish_events` com o histórico de publicações
- RLS: só usuário autenticado lê e escreve; o site público não acessa o banco
- bucket `fotos` (público para leitura) para as imagens dos itens

As migrations seguintes acrescentam:

- `payments` + funções `registrar_pagamento` / `estornar_pagamento` (financeiro)
- `pageviews` + RPC `registrar_visita` (contador de visitas do cardápio)
- `leads` (funil de prospecção da aba **Leads**)
- `prospecting_scripts` + RLS (biblioteca da aba **Scripts**)

## Abas do painel

- **Clientes** — cadastro, editor de cardápio, status e **Publicar site**
- **Leads** — prospecção com follow-up; **Virar cliente** abre o cadastro já
  preenchido e marca o lead como cliente ao salvar
- **Scripts** — biblioteca de abordagens por etapa da negociação, com respostas,
  relacionadas e dicas; CRUD manual e importação/exportação em JSON
- **Financeiro** — vencimentos, cobrança no WhatsApp, recebimento e estorno
- **Analytics** — visitas por cardápio (contador próprio; Umami é o detalhe)

## Publicar o site pelo painel

O botão **Publicar site** chama a Edge Function `publish`, que dispara o build
hook do Cloudflare Pages. Para configurar:

```bash
# 1. No Cloudflare: projeto do site → Settings → Builds & deployments →
#    Deploy hooks → Add deploy hook. Copie a URL.

# 2. Publique a função e guarde o segredo. --use-api dispensa Docker.
npx supabase login
npx supabase functions deploy publish --use-api --remote=SEU_PROJECT_REF
npx supabase secrets set BUILD_HOOK=https://api.cloudflare.com/client/v4/pages/webhooks/deploy_hooks/SEU_HOOK \
  --remote=SEU_PROJECT_REF
```

O nome antigo `NETLIFY_BUILD_HOOK` continua aceito como fallback (é o nome que a
função publicada hoje usa).

O `SUPABASE_URL` e a `SERVICE_ROLE_KEY` são injetadas automaticamente pelo
Supabase em toda Edge Function.

Sem a função, o botão mostra “A função publish ainda não foi publicada” — o
resto do painel continua funcionando.

## Deploy (Cloudflare Pages)

O painel é um **segundo projeto** no Cloudflare Pages, no mesmo repositório:

1. **Workers & Pages → Create → Pages → Connect to Git** e escolha o repositório.
2. Configure o projeto:
   - **Root directory**: `admin`
   - **Build command**: `npm ci && npm run build`
   - **Build output directory**: `dist`
   - **Variável**: `NODE_VERSION=22`
3. Em **Environment variables**, adicione:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Em **Custom domains**, adicione `admin.flowizehub.com`.

O `public/_headers` já cuida do `noindex`, dos headers de segurança e do cache.
O painel não tem `404.html`, então o Cloudflare Pages faz o fallback da SPA
automaticamente (qualquer rota desconhecida cai no `index.html`).

> A anon key pode ficar no navegador: quem protege os dados é o RLS. A
> `service_role` **nunca** entra aqui — ela só é usada no build do site e na
> Edge Function.

## Build do site com os dados do Supabase

O site (`../web`) continua estático. No build, ele lê a tabela `clients` quando
estas variáveis existem no Cloudflare Pages:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Sem elas, o build usa os JSONs locais de `web/src/data/clientes`.

## Schema compartilhado

`src/lib/schema.ts` é uma cópia fiel de `web/src/lib/schema.ts`. Depois de mudar
o schema no site:

```bash
cp ../web/src/lib/schema.ts src/lib/schema.ts
npm run checar-schema
```

O script falha se as duas cópias estiverem diferentes.

## Estrutura

```
src/
├─ components/
│  ├─ CardapioEditor.tsx   # categorias, itens, opções, fotos e ilustrações
│  ├─ Layout.tsx
│  └─ SeloStatus.tsx
├─ lib/
│  ├─ db.ts                # CRUD, upload e publicação (Supabase ou demo)
│  ├─ demo.ts              # dados de demonstração no localStorage
│  ├─ format.ts
│  ├─ schema.ts            # cópia do schema do site
│  ├─ supabase.ts
│  └─ types.ts
└─ pages/
   ├─ Clientes.tsx         # lista, busca, filtro e publicar
   ├─ ClienteEditor.tsx    # dados, cardápio e financeiro
   └─ Login.tsx
```
