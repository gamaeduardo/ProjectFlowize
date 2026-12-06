import { SITE_URL } from './site';

/**
 * Endereço das prévias do site.
 *
 * Em produção usa o mesmo domínio do site; no desenvolvimento dá para apontar
 * `VITE_PREVIEW_URL` para o Astro local (`http://localhost:4321`).
 */
export const PREVIEW_URL = (import.meta.env.VITE_PREVIEW_URL || SITE_URL).replace(/\/+$/, '');

export function urlPreview(molde: string): string {
  return `${PREVIEW_URL}/preview/${molde}`;
}

/** Dados editáveis de um molde no playground. Nunca vão para o banco. */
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

/** Arquivo baixado/importado para continuar um teste depois. */
export type Dataset = {
  app: 'flowize';
  versao: 1;
  molde: string;
  geradoEm: string;
  dados: PlaygroundDados;
};

export const ROTULOS_ESTRUTURA: Record<string, string> = {
  vitrine: 'Vitrine',
  revista: 'Revista',
  lista: 'Lista',
  balcao: 'Balcão',
};

export function rotuloEstrutura(estrutura: string): string {
  return ROTULOS_ESTRUTURA[estrutura] ?? estrutura;
}

export function montarDataset(molde: string, dados: PlaygroundDados): Dataset {
  return {
    app: 'flowize',
    versao: 1,
    molde,
    geradoEm: new Date().toISOString(),
    dados,
  };
}

function texto(valor: unknown, padrao = ''): string {
  return typeof valor === 'string' ? valor : padrao;
}

function numero(valor: unknown): number {
  const convertido = typeof valor === 'number' ? valor : Number(valor);
  return Number.isFinite(convertido) && convertido >= 0 ? convertido : 0;
}

function mapaTexto(valor: unknown, manterVazios = false): Record<string, string> {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return {};
  const saida: Record<string, string> = {};
  for (const [chave, item] of Object.entries(valor as Record<string, unknown>)) {
    if (typeof item !== 'string') continue;
    const limpo = item.trim();
    if (limpo || manterVazios) saida[chave] = limpo;
  }
  return saida;
}

function horario(valor: unknown): { abre: string; fecha: string } | null {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return null;
  const bruto = valor as Record<string, unknown>;
  const abre = texto(bruto.abre);
  const fecha = texto(bruto.fecha);
  return abre && fecha ? { abre, fecha } : null;
}

/**
 * Lê um dataset gerado pelo playground (ou só o bloco `dados`) e devolve os
 * valores já normalizados. Mensagens de erro são em português para o painel.
 */
export function lerDataset(conteudo: string): Dataset {
  let bruto: unknown;
  try {
    bruto = JSON.parse(conteudo);
  } catch {
    throw new Error('JSON inválido. Confira vírgulas, aspas e chaves.');
  }

  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) {
    throw new Error('O arquivo não parece um dataset do playground.');
  }

  const envelope = bruto as Record<string, unknown>;
  if (typeof envelope.app === 'string' && envelope.app !== 'flowize') {
    throw new Error('Este arquivo não foi gerado pelo Flowize.');
  }

  const fonte = (
    envelope.dados && typeof envelope.dados === 'object' && !Array.isArray(envelope.dados)
      ? envelope.dados
      : envelope
  ) as Record<string, unknown>;

  const molde = texto(envelope.molde);
  if (!molde) throw new Error('O dataset precisa informar o molde.');

  return {
    app: 'flowize',
    versao: 1,
    molde,
    geradoEm: texto(envelope.geradoEm, new Date().toISOString()),
    dados: {
      nome: texto(fonte.nome, 'Meu cardápio'),
      slogan: texto(fonte.slogan),
      logo: texto(fonte.logo),
      hero: texto(fonte.hero),
      pattern: texto(fonte.pattern),
      whatsapp: texto(fonte.whatsapp),
      endereco: texto(fonte.endereco),
      tempo: texto(fonte.tempo),
      taxa: numero(fonte.taxa),
      horario: horario(fonte.horario),
      cores: mapaTexto(fonte.cores),
      fotos: mapaTexto(fonte.fotos, true),
    },
  };
}
