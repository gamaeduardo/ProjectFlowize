// @ts-check
import { defineConfig } from 'astro/config';

// Fonte única da URL pública. Enquanto o domínio próprio não existe, o build
// nasce apontando para o Pages; quando o domínio chegar, basta trocar a variável.
const site = process.env.PUBLIC_SITE_URL || 'https://flowizehub.pages.dev';

// https://astro.build/config
export default defineConfig({
  site,
  trailingSlash: 'never',
  build: {
    format: 'file',
  },
});
