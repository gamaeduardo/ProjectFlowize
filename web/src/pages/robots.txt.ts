import type { APIRoute } from 'astro';

// Gerado no build para que o sitemap acompanhe PUBLIC_SITE_URL.
const site = (import.meta.env.PUBLIC_SITE_URL || 'https://flowizehub.pages.dev').replace(/\/$/, '');

export const GET: APIRoute = () =>
  new Response(
    `User-agent: *\nAllow: /\nDisallow: /preview/\nDisallow: /admin/\n\nSitemap: ${site}/sitemap.xml\n`,
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
