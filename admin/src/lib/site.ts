/**
 * Endereço público dos cardápios.
 *
 * Fonte única do painel: enquanto o domínio próprio não existe, aponta para o
 * Cloudflare Pages. Quando o domínio chegar, troca-se `VITE_SITE_URL` no build.
 */
export const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://flowizehub.pages.dev').replace(
  /\/+$/,
  '',
);

/** Ex.: `flowizehub.pages.dev` — para exibir no editor, sem protocolo. */
export const SITE_HOST = SITE_URL.replace(/^https?:\/\//, '');
