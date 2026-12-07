import { z } from 'zod';

/**
 * Biblioteca de scripts de prospecção.
 *
 * O conteúdo é dividido por etapas da negociação. Cada script tem um texto
 * principal, exemplos de quando usar, respostas prontas, scripts relacionados
 * e dicas. A mesma estrutura vale para o painel, o modo demonstração e o JSON
 * importado em massa.
 */

export const SITUACOES_SCRIPT = [
  {
    valor: 'primeiro-contato',
    rotulo: 'Primeiro contato',
    descricao: 'Abrir a conversa sem parecer propaganda.',
  },
  {
    valor: 'qualificacao',
    rotulo: 'Qualificação',
    descricao: 'Entender o momento, o canal e o tamanho da operação.',
  },
  {
    valor: 'demonstracao',
    rotulo: 'Demonstração',
    descricao: 'Mostrar o cardápio funcionando no contexto do negócio.',
  },
  {
    valor: 'proposta',
    rotulo: 'Proposta e preço',
    descricao: 'Apresentar valor, o que está incluso e o investimento.',
  },
  {
    valor: 'objecoes',
    rotulo: 'Objeções',
    descricao: 'Responder travas comuns sem discutir com o cliente.',
  },
  {
    valor: 'follow-up',
    rotulo: 'Follow-up',
    descricao: 'Voltar à conversa sem cobrar resposta.',
  },
  {
    valor: 'fechamento',
    rotulo: 'Fechamento',
    descricao: 'Transformar interesse em próximo passo concreto.',
  },
  {
    valor: 'implantacao',
    rotulo: 'Implantação',
    descricao: 'Coletar material e colocar o cardápio no ar.',
  },
  {
    valor: 'pos-venda',
    rotulo: 'Pós-venda e indicação',
    descricao: 'Manter perto, reativar e pedir indicação.',
  },
] as const;

export type SituacaoScript = (typeof SITUACOES_SCRIPT)[number]['valor'];

export type RespostaScript = {
  pergunta: string;
  resposta: string;
};

export type ScriptProspeccao = {
  id: string;
  /** Identificador estável usado pelos scripts relacionados e pelo JSON. */
  slug: string;
  situacao: SituacaoScript;
  titulo: string;
  objetivo: string;
  quando_usar: string[];
  mensagem: string;
  respostas: RespostaScript[];
  /** Slugs de outros scripts da biblioteca. */
  relacionadas: string[];
  dicas: string[];
  tags: string[];
  ordem: number;
  created_at: string;
  updated_at: string;
};

export type ScriptEntrada = Omit<ScriptProspeccao, 'id' | 'created_at' | 'updated_at'>;

export function situacaoPorValor(valor: string) {
  return SITUACOES_SCRIPT.find((situacao) => situacao.valor === valor);
}

export function rotuloSituacao(valor: string): string {
  return situacaoPorValor(valor)?.rotulo ?? valor;
}

export function descricaoSituacao(valor: string): string {
  return situacaoPorValor(valor)?.descricao ?? '';
}

export function ordemSituacao(valor: string): number {
  const indice = SITUACOES_SCRIPT.findIndex((situacao) => situacao.valor === valor);
  return indice === -1 ? SITUACOES_SCRIPT.length : indice;
}

/** Sem acento, minúsculo e com hífen: serve para slug e para comparar texto. */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function slugificar(texto: string): string {
  const slug = normalizarTexto(texto)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 80)
    .replace(/-+$/g, '');
  return slug || 'script';
}

/** Acrescenta -2, -3… até o slug não colidir com os já usados. */
export function slugUnico(base: string, usados: Set<string>): string {
  const limpo = slugificar(base);
  if (!usados.has(limpo)) return limpo;
  let sufixo = 2;
  let candidato = `${limpo}-${sufixo}`;
  while (usados.has(candidato)) {
    sufixo += 1;
    candidato = `${limpo}-${sufixo}`;
  }
  return candidato;
}

function normalizarSituacao(valor: string): SituacaoScript | null {
  const chave = normalizarTexto(valor);
  const chaveSlug = chave.replace(/\s+/g, '-');
  const encontrada = SITUACOES_SCRIPT.find((situacao) => {
    const rotulo = normalizarTexto(situacao.rotulo);
    const rotuloSlug = rotulo.replace(/\s+/g, '-');
    return (
      situacao.valor === chaveSlug ||
      situacao.valor === chave ||
      rotulo === chave ||
      rotuloSlug === chaveSlug
    );
  });
  return encontrada?.valor ?? null;
}

const listaTextoSchema = z.union([z.array(z.string()), z.string()]);

const respostaImportadaSchema = z.union([
  z.object({
    pergunta: z.string().trim().min(1, 'informe a pergunta'),
    resposta: z.string().trim().min(1, 'informe a resposta'),
  }),
  z.tuple([
    z.string().trim().min(1, 'informe a pergunta'),
    z.string().trim().min(1, 'informe a resposta'),
  ]),
]);

const scriptImportadoSchema = z.object({
  slug: z.string().optional(),
  situacao: z.string().trim().min(1, 'informe a situação'),
  titulo: z.string().trim().min(3, 'o título precisa ter ao menos 3 letras').max(120),
  objetivo: z.string().optional(),
  quando_usar: listaTextoSchema.optional(),
  mensagem: z.string().trim().min(20, 'a mensagem precisa ter ao menos 20 letras'),
  respostas: z.array(respostaImportadaSchema).optional(),
  relacionadas: listaTextoSchema.optional(),
  dicas: listaTextoSchema.optional(),
  tags: listaTextoSchema.optional(),
  ordem: z.number().int().nonnegative().optional(),
});

function listaDeCampo(valor: string[] | string | undefined, tipo: 'linha' | 'tag'): string[] {
  if (valor === undefined) return [];
  const lista = Array.isArray(valor)
    ? valor
    : valor.split(tipo === 'tag' ? /[\n,;]+/ : /\n+/);
  return lista.map((item) => item.trim()).filter(Boolean);
}

function normalizarRespostas(
  respostas: Array<{ pergunta: string; resposta: string } | [string, string]> | undefined,
): RespostaScript[] {
  if (!respostas) return [];
  return respostas.map((item) =>
    Array.isArray(item) ? { pergunta: item[0].trim(), resposta: item[1].trim() } : item,
  );
}

export type ResultadoImportacao = {
  scripts: ScriptEntrada[];
  erros: string[];
};

/**
 * Lê um JSON em massa. Aceita uma lista direta ou um objeto com `scripts`,
 * `biblioteca` ou `items`. Também aceita situação pelo slug ou pelo rótulo e
 * relacionadas pelo título ou pelo slug.
 */
export function parsearImportacao(
  texto: string,
  existentes: ScriptProspeccao[] = [],
): ResultadoImportacao {
  if (!texto.trim()) return { scripts: [], erros: [] };

  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch (erro) {
    return {
      scripts: [],
      erros: [`JSON inválido: ${erro instanceof Error ? erro.message : 'não foi possível ler.'}`],
    };
  }

  const objeto = bruto as { scripts?: unknown; biblioteca?: unknown; items?: unknown };
  const lista = Array.isArray(bruto)
    ? bruto
    : Array.isArray(objeto?.scripts)
      ? objeto.scripts
      : Array.isArray(objeto?.biblioteca)
        ? objeto.biblioteca
        : Array.isArray(objeto?.items)
          ? objeto.items
          : null;

  if (!lista) {
    return {
      scripts: [],
      erros: ['O JSON precisa ser uma lista de scripts ou um objeto com a chave "scripts".'],
    };
  }

  const erros: string[] = [];
  const scripts: ScriptEntrada[] = [];
  const slugsUsados = new Set<string>();

  lista.forEach((item, indice) => {
    const resultado = scriptImportadoSchema.safeParse(item);
    if (!resultado.success) {
      const detalhes = resultado.error.issues
        .map((issue) => `${issue.path.join('.') || 'script'}: ${issue.message}`)
        .join('; ');
      erros.push(`Script ${indice + 1}: ${detalhes}`);
      return;
    }

    const dados = resultado.data;
    const situacao = normalizarSituacao(dados.situacao);
    if (!situacao) {
      erros.push(
        `Script ${indice + 1} (${dados.titulo}): situação "${dados.situacao}" desconhecida. ` +
          `Use ${SITUACOES_SCRIPT.map((s) => s.valor).join(', ')}.`,
      );
      return;
    }

    const base = slugificar(dados.slug || dados.titulo);
    let slug = base;
    let sufixo = 2;
    while (slugsUsados.has(slug)) {
      slug = `${base}-${sufixo}`;
      sufixo += 1;
    }
    slugsUsados.add(slug);

    scripts.push({
      slug,
      situacao,
      titulo: dados.titulo,
      objetivo: dados.objetivo?.trim() ?? '',
      quando_usar: listaDeCampo(dados.quando_usar, 'linha'),
      mensagem: dados.mensagem,
      respostas: normalizarRespostas(dados.respostas),
      relacionadas: listaDeCampo(dados.relacionadas, 'tag'),
      dicas: listaDeCampo(dados.dicas, 'linha'),
      tags: listaDeCampo(dados.tags, 'tag').map((tag) => tag.toLowerCase()),
      ordem: dados.ordem ?? scripts.length + 1,
    });
  });

  // Relacionadas podem vir por título. Procura nos scripts atuais e no lote.
  const porTitulo = new Map(
    existentes.map((script) => [normalizarTexto(script.titulo), script.slug]),
  );
  for (const script of scripts) porTitulo.set(normalizarTexto(script.titulo), script.slug);
  for (const script of scripts) {
    script.relacionadas = Array.from(
      new Set(
        script.relacionadas.map((relacionada) => {
          const porNome = porTitulo.get(normalizarTexto(relacionada));
          return porNome ?? slugificar(relacionada);
        }),
      ),
    );
  }

  return { scripts, erros };
}
