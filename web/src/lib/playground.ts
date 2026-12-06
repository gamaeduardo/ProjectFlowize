import { menuConfigSchema, type MenuConfig } from './schema';
import type { Molde } from './moldes';

/**
 * Dados editáveis no playground.
 *
 * O playground não publica nada e não grava no banco: as páginas `/preview/*`
 * são geradas no build com um cardápio de demonstração local e recebem os
 * valores do painel por `postMessage`.
 */
export type PlaygroundDados = {
  nome: string;
  slogan: string;
  logo: string;
  hero: string;
  pattern: string;
  whatsapp: string;
  endereco: string;
  tempo: string;
  taxa: number;
  horario: { abre: string; fecha: string } | null;
  cores: Record<string, string>;
  fotos: Record<string, string>;
};

export type FotoPlayground = {
  chave: string;
  nome: string;
  categoria?: string;
};

const modulos = import.meta.glob<{ default: unknown }>('../data/clientes/*.json', {
  eager: true,
});

const demonstracoes = Object.entries(modulos)
  .map(([caminho, modulo]) => {
    const slug = caminho.split('/').pop()!.replace(/\.json$/, '');
    const resultado = menuConfigSchema.safeParse(modulo.default);
    return resultado.success ? { slug, cfg: resultado.data } : null;
  })
  .filter((item): item is { slug: string; cfg: MenuConfig } => Boolean(item));

/** Cardápio de demonstração associado ao molde (os exemplos locais já cobrem os 14). */
export function demoDoMolde(molde: Molde): { slug: string; cfg: MenuConfig } {
  const encontrado = demonstracoes.find(({ cfg }) => cfg.molde === molde.slug);
  if (encontrado) return encontrado;

  return { slug: `preview-${molde.slug}`, cfg: configuracaoDeReserva(molde) };
}

function configuracaoDeReserva(molde: Molde): MenuConfig {
  return menuConfigSchema.parse({
    pacote: molde.pacote,
    status: 'dev',
    molde: molde.slug,
    nome: molde.nome,
    slogan: molde.descricao,
    whatsapp: '5511999999999',
    tempo: '30–45 min',
    taxa: 5,
    horario: { abre: '18:00', fecha: '23:00' },
    pagamentos: ['Pix', 'Cartão na entrega', 'Dinheiro'],
    categorias: [
      {
        nome: 'Destaques da casa',
        itens: [
          { nome: 'Mais pedido', desc: 'O favorito da clientela.', preco: 29 },
          { nome: 'Clássico', desc: 'Receita tradicional da casa.', preco: 35 },
        ],
      },
      {
        nome: 'Para acompanhar',
        itens: [{ nome: 'Bebida gelada', desc: 'Lata 350 ml.', preco: 7 }],
      },
    ],
  });
}

/** Valores iniciais enviados ao painel quando o iframe termina de carregar. */
export function dadosIniciais(molde: Molde, cfg: MenuConfig): PlaygroundDados {
  return {
    nome: cfg.nome,
    slogan: cfg.slogan ?? '',
    logo: cfg.logo ?? '',
    hero: molde.arte.hero,
    pattern: molde.arte.pattern,
    whatsapp: cfg.whatsapp,
    endereco: cfg.endereco ?? '',
    tempo: cfg.tempo ?? '',
    taxa: cfg.taxa ?? 0,
    horario: cfg.horario ?? null,
    cores: { ...molde.cores, ...(cfg.cores ?? {}) },
    fotos: {},
  };
}
