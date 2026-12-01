import dados from '../../../moldes.json';
import type { MenuConfig } from './schema';
import { cssVars, textoSobre } from './theme';

/**
 * Molde = preset de estrutura + tema + pack de arte.
 *
 * O catálogo fica em `moldes.json`, na raiz do repositório, para o site e o
 * painel lerem a mesma lista. Só os moldes com `pronto: true` têm estrutura
 * implementada; os demais aparecem no catálogo como "em breve".
 */
export type Estrutura = 'lista' | 'balcao' | 'vitrine' | 'revista';

export type Molde = {
  slug: string;
  nome: string;
  nicho: string;
  estrutura: Estrutura;
  pacote: 'simples' | 'completo';
  pronto: boolean;
  descricao: string;
  cores: Record<string, string>;
  fontes: { titulo: string; texto: string };
  raio: string;
  arte: { hero: string; pattern: string; logo: string };
};

export const MOLDES = dados as Molde[];

export function moldePorSlug(slug?: string | null): Molde | undefined {
  if (!slug) return undefined;
  return MOLDES.find((molde) => molde.slug === slug);
}

/** Pacote que vale na tela: teste roda sempre no Simples. */
export function pacoteDoCliente(cfg: MenuConfig): 'simples' | 'completo' {
  return cfg.status === 'teste' ? 'simples' : cfg.pacote;
}

export function moldeDoCliente(cfg: MenuConfig): Molde | undefined {
  const molde = moldePorSlug(cfg.molde);
  if (!molde?.pronto || molde.pacote !== pacoteDoCliente(cfg)) return undefined;
  return molde;
}

/** Estrutura pronta para renderizar, ou `null` para usar o desenho padrão. */
export function estruturaDoCliente(cfg: MenuConfig): Estrutura | null {
  return moldeDoCliente(cfg)?.estrutura ?? null;
}

/**
 * Tema do cardápio: as cores do molde são o padrão e as cores do cliente
 * sobrescrevem. Assim o cliente troca o destaque sem perder a identidade do
 * molde.
 */
export function temaDoCliente(cfg: MenuConfig): { cores: Record<string, string>; vars: string } {
  const molde = moldeDoCliente(cfg);
  const cores = { ...(molde?.cores ?? {}), ...(cfg.cores ?? {}) };
  const extras = molde
    ? `--fonte-titulo:${molde.fontes.titulo};--fonte-texto:${molde.fontes.texto};--raio:${molde.raio};`
    : '';

  // `textoDestaque` serve para escrever sobre o destaque; no hero o fundo é a
  // capa, que pode ser clara ou escura. Este token resolve os dois casos.
  const textCapa = `--textoCapa:${textoSobre(cores.capa)};`;

  // Cada estrutura tem seus próprios padrões, mas as quatro dividem a mesma
  // página de build. Definir aqui garante que o tema do molde/cliente mande,
  // sem depender de qual bloco de CSS sobrou na folha compartilhada.
  const derivadas =
    '--muted:color-mix(in srgb,var(--texto) 58%,var(--fundo));' +
    '--linha:color-mix(in srgb,var(--texto) 14%,var(--fundo));';

  return { cores, vars: cssVars(cores) + textCapa + derivadas + extras };
}
