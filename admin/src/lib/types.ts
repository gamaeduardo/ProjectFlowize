// Cópia fiel de web/src/lib/schema.ts.
// Rode `npm run checar-schema` no admin depois de mudar o schema no site.

import type { Banner, Categoria } from './schema';

export type { MenuConfig, Item, Categoria, Arte, Banner, ModoEntrega } from './schema';

export type Status = 'dev' | 'teste' | 'ativo' | 'inativo';
export type Pacote = 'simples' | 'completo';

/** Linha da tabela `clients` como o painel usa. */
export type Cliente = {
  id: string;
  slug: string;
  nome: string;
  slogan: string | null;
  pacote: Pacote;
  status: Status;
  /** Fim do teste (AAAA-MM-DD). Preservado depois da conversão. */
  teste_ate: string | null;
  /** Pausa o cardápio sem mudar o status nem parar a cobrança. */
  manutencao: boolean;
  /** Abertura curta ao carregar. Só no Completo; ativa por padrão. */
  splash: boolean;
  /** Até 3 banners estáticos, sem autoplay. Só no Completo. */
  banners: Banner[];
  /** Faixa promocional em bloco. Só no Completo. */
  faixa: string | null;
  /** Logo do cliente. Sem ela, o cardápio usa as iniciais. */
  logo: string | null;
  /** Molde escolhido (ver moldes.json). */
  molde: string | null;
  whatsapp: string;
  instagram: string | null;
  endereco: string | null;
  maps_url: string | null;
  tempo: string | null;
  taxa: number | null;
  /** Como a taxa de entrega é cobrada. */
  taxa_modo: 'desativado' | 'fixo' | 'por_km';
  /** Valor por quilômetro no modo `por_km`. */
  taxa_km: number;
  horario: { abre: string; fecha: string } | null;
  pagamentos: string[];
  cores: Record<string, string>;
  categorias: Categoria[];
  analytics_website_id: string | null;
  dia_vencimento: number | null;
  valor_mensal: number | null;
  paid_until: string | null;
  notas: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ClienteEntrada = Omit<
  Cliente,
  'id' | 'created_at' | 'updated_at' | 'published_at'
>;

export type EventoPublicacao = {
  id: number;
  created_at: string;
  status: 'disparado' | 'falhou';
  mensagem: string | null;
};

/** Linha da tabela `payments`. */
export type Pagamento = {
  id: string;
  client_id: string;
  valor: number;
  pago_em: string;
  referencia: string | null;
  paid_until_anterior: string | null;
  paid_until_novo: string | null;
  created_at: string;
};

/** Linha da tabela `pageviews`: visitas de um cardápio em um dia. */
export type Visita = {
  client_id: string;
  dia: string;
  visitas: number;
  pedidos_iniciados: number;
  pedidos_enviados: number;
};

export type EtapaLead = 'novo' | 'contatado' | 'negociando' | 'cliente' | 'perdido';
export type OrigemLead = 'maps' | 'instagram' | 'indicacao' | 'whatsapp' | 'outro';

/** Linha da tabela `leads`: prospecção até virar cliente. */
export type Lead = {
  id: string;
  nome: string;
  telefone: string | null;
  instagram: string | null;
  maps_url: string | null;
  bairro: string | null;
  origem: OrigemLead;
  etapa: EtapaLead;
  proximo_followup: string | null;
  notas: string | null;
  client_id: string | null;
  created_at: string;
  updated_at: string;
};

export type LeadEntrada = Omit<Lead, 'id' | 'created_at' | 'updated_at'>;
