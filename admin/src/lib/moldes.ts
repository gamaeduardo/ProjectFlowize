import dados from '../../../moldes.json';

/**
 * Catálogo de moldes compartilhado com o site (moldes.json na raiz).
 * O painel só oferece os moldes prontos para o pacote do cliente.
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

export function moldesDoPacote(pacote: 'simples' | 'completo'): Molde[] {
  return MOLDES.filter((molde) => molde.pronto && molde.pacote === pacote);
}
