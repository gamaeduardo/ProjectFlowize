import { z } from 'zod';

export const arteSchema = z.object({
  tipo: z.string().min(1),
  cores: z.array(z.string()).min(1),
  fundo: z.string().optional(),
});

export const opcaoSchema = z.tuple([z.string(), z.number().nonnegative()]);

/** Etiquetas curadas: texto livre quebraria o layout. */
export const ETIQUETAS = ['novo', 'classico', 'popular', 'vegano', 'picante', 'lowcal'] as const;
export const etiquetaSchema = z.enum(ETIQUETAS);

export const adicionalSchema = z.object({
  nome: z.string().min(1),
  preco: z.number().nonnegative(),
});

/** Como a entrega é cobrada no cardápio. */
export const modoEntregaSchema = z.enum(['desativado', 'fixo', 'por_km']);

/** Banner estático do Completo. Sem autoplay: é só um bloco de conteúdo. */
export const bannerSchema = z.object({
  titulo: z.string().min(1),
  texto: z.string().optional(),
  foto: z.string().optional(),
  link: z.string().optional(),
});

export const itemSchema = z
  .object({
    nome: z.string().min(1),
    desc: z.string().optional(),
    preco: z.number().nonnegative().optional(),
    opcoes: z.array(opcaoSchema).min(1).optional(),
    foto: z.string().optional(),
    destaque: z.number().int().optional(),
    arte: arteSchema.optional(),
    /** Continua visível, mas não entra no pedido. */
    esgotado: z.boolean().optional(),
    etiqueta: etiquetaSchema.optional(),
    ingredientes: z.array(z.string().min(1)).optional(),
    porcao: z.string().optional(),
    adicionais: z.array(adicionalSchema).max(8).optional(),
    /** Painel de cor atrás da foto. Só vale no Completo. */
    cor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use uma cor no formato #rrggbb.').optional(),
  })
  .refine((item) => item.preco !== undefined || (item.opcoes?.length ?? 0) > 0, {
    message: 'O item precisa ter "preco" ou "opcoes".',
    path: ['preco'],
  });

export const categoriaSchema = z.object({
  nome: z.string().min(1),
  /** Foto da categoria; sem ela, o cardápio usa um ícone de linha. */
  foto: z.string().optional(),
  itens: z.array(itemSchema).min(1),
});

/**
 * Limites internos. O Simples tem teto visível só quando chega perto; o
 * Completo tem um teto técnico que nunca é apresentado como "limite do pacote".
 */
export const LIMITES = {
  simples: { itens: 40, categorias: 8, opcoes: 4 },
  completo: { itens: 80, categorias: 16, opcoes: 8 },
} as const;

function mensagemLimite(pacote: 'simples' | 'completo', limite: number, tipo: string): string {
  if (pacote === 'simples') {
    return `Esse cardápio chegou ao tamanho do Simples (${limite} ${tipo}). O Completo remove o limite.`;
  }
  return 'Esse cardápio atingiu o tamanho máximo suportado. Fale com o suporte para ampliar.';
}

export const menuConfigSchema = z.object({
  pacote: z.enum(['simples', 'completo']),
  status: z.enum(['dev', 'teste', 'ativo', 'inativo']),
  /** Logo do cliente. Sem ela, o cardápio usa as iniciais. */
  logo: z.string().optional(),
  /** Molde escolhido (ver moldes.json). Sem ele, usa o desenho padrão do pacote. */
  molde: z.string().optional(),
  /** Fim do teste (AAAA-MM-DD). Preservado depois da conversão. */
  teste_ate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato AAAA-MM-DD.')
    .optional(),
  /** Pausa o cardápio com página amigável, sem mudar o status. */
  manutencao: z.boolean().optional(),
  /** Abertura curta ao carregar. Só no Completo; ativa por padrão. */
  splash: z.boolean().optional(),
  /** Até 3 banners estáticos, sem autoplay. Só no Completo. */
  banners: z.array(bannerSchema).max(3).optional(),
  /** Faixa promocional em bloco. Só no Completo. */
  faixa: z.string().optional(),
  nome: z.string().min(1),
  slogan: z.string().optional(),
  endereco: z.string().optional(),
  maps_url: z
    .string()
    .url('Use a URL completa do Maps, ex.: https://maps.app.goo.gl/…')
    .optional(),
  analytics_website_id: z.string().optional(),
  whatsapp: z
    .string()
    .regex(/^\d{10,15}$/, 'Use apenas dígitos, ex.: 5511999999999.'),
  instagram: z.string().optional(),
  tempo: z.string().optional(),
  /** Valor fixo da entrega. Também é a base de compatibilidade dos cardápios antigos. */
  taxa: z.number().nonnegative().optional(),
  /** `desativado` cobra à parte no atendimento; `por_km` usa a distância calculada. */
  taxa_modo: modoEntregaSchema.optional(),
  /** Valor cobrado por quilômetro no modo `por_km`. */
  taxa_km: z.number().nonnegative().optional(),
  horario: z.object({ abre: z.string(), fecha: z.string() }).optional(),
  pagamentos: z.array(z.string()).optional(),
  cores: z.record(z.string(), z.string()).optional(),
  categorias: z.array(categoriaSchema).min(1),
}).superRefine((cfg, ctx) => {
  const limite = LIMITES[cfg.pacote];
  const totalItens = cfg.categorias.reduce((soma, categoria) => soma + categoria.itens.length, 0);

  if (cfg.categorias.length > limite.categorias) {
    ctx.addIssue({
      code: 'custom',
      path: ['categorias'],
      message: mensagemLimite(cfg.pacote, limite.categorias, 'categorias'),
    });
  }

  if (totalItens > limite.itens) {
    ctx.addIssue({
      code: 'custom',
      path: ['categorias'],
      message: mensagemLimite(cfg.pacote, limite.itens, 'itens'),
    });
  }

  cfg.categorias.forEach((categoria, ci) => {
    categoria.itens.forEach((item, ii) => {
      if ((item.opcoes?.length ?? 0) > limite.opcoes) {
        ctx.addIssue({
          code: 'custom',
          path: ['categorias', ci, 'itens', ii, 'opcoes'],
          message: mensagemLimite(cfg.pacote, limite.opcoes, 'opções por item'),
        });
      }

      // Campos exclusivos do Completo não são barrados aqui: um cliente que
      // voltou para o Simples mantém os dados, e o renderer os ignora.
    });
  });
});

export type MenuConfig = z.infer<typeof menuConfigSchema>;
export type Item = z.infer<typeof itemSchema>;
export type Categoria = z.infer<typeof categoriaSchema>;
export type Arte = z.infer<typeof arteSchema>;
export type Adicional = z.infer<typeof adicionalSchema>;
export type Banner = z.infer<typeof bannerSchema>;
export type Etiqueta = z.infer<typeof etiquetaSchema>;
export type ModoEntrega = z.infer<typeof modoEntregaSchema>;
