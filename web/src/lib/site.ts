/**
 * Dados comerciais da Flowize usados na landing e nos CTAs.
 *
 * A URL pública vem de `PUBLIC_SITE_URL` (mesma variável lida pelo
 * `astro.config.mjs`). Enquanto o domínio próprio não existe, o fallback é o
 * subdomínio do Cloudflare Pages. Trocar de domínio é trocar a variável.
 *
 * TODO: trocar o WhatsApp abaixo pelo número comercial real antes de publicar.
 */
const urlPublica = (import.meta.env.PUBLIC_SITE_URL || 'https://flowizehub.pages.dev').replace(
  /\/+$/,
  '',
);

/** Ex.: `https://flowizehub.pages.dev` */
export const siteUrl = urlPublica;

/** Ex.: `flowizehub.pages.dev` — usado em textos da landing e do painel. */
export const dominio = urlPublica.replace(/^https?:\/\//, '');

export const site = {
  nome: 'Flowize',
  dominio,
  whatsapp: '5511999999999',
  whatsappExibicao: '(11) 99999-9999',
  instagram: '',
  email: '',
};

export function waLink(
  mensagem = 'Olá! Quero saber mais sobre o cardápio digital da Flowize.',
): string {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(mensagem)}`;
}

if (site.whatsapp === '5511999999999') {
  console.warn(
    '[Flowize] O WhatsApp de contato ainda é o placeholder. Troque em src/lib/site.ts antes de publicar.',
  );
}
