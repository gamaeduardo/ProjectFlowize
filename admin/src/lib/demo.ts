import scriptsProspeccao from '../data/scripts-prospeccao.json';
import acai from '../../../web/src/data/clientes/acai-do-norte.json';
import beco from '../../../web/src/data/clientes/beco-do-lanche.json';
import boteco from '../../../web/src/data/clientes/boteco-do-ze.json';
import cafe from '../../../web/src/data/clientes/cafe-da-esquina.json';
import chapa from '../../../web/src/data/clientes/chapa-burger.json';
import copao from '../../../web/src/data/clientes/copao-da-praca.json';
import doce from '../../../web/src/data/clientes/doce-atelie.json';
import forno from '../../../web/src/data/clientes/forno-da-vila.json';
import lanchonete from '../../../web/src/data/clientes/lanchonete-da-ana.json';
import manjericao from '../../../web/src/data/clientes/casa-manjericao.json';
import marmita from '../../../web/src/data/clientes/bendita-marmita.json';
import padoca from '../../../web/src/data/clientes/pao-da-vila.json';
import pizzaria from '../../../web/src/data/clientes/pizzaria-do-joao.json';
import sakura from '../../../web/src/data/clientes/sakura-sushi.json';
import tacos from '../../../web/src/data/clientes/tacos-del-fuego.json';
import verde from '../../../web/src/data/clientes/verde-no-prato.json';
import { hojeISO, paraISO, somarDias } from './datas';
import type { Cliente, Lead, Pagamento, Visita } from './types';
import type { ScriptEntrada, ScriptProspeccao } from './scripts';

/**
 * Modo demonstração: usa os mesmos JSONs de web/src/data/clientes e guarda as
 * alterações no localStorage. Serve para testar o painel sem Supabase.
 */
const CHAVE = 'flowize:demo:clientes:v1';

type JsonCliente = {
  nome: string;
  slogan?: string;
  logo?: string;
  molde?: string;
  pacote: 'simples' | 'completo';
  status: 'dev' | 'teste' | 'ativo' | 'inativo';
  splash?: boolean;
  banners?: unknown;
  faixa?: string;
  whatsapp: string;
  instagram?: string;
  endereco?: string;
  tempo?: string;
  taxa?: number;
  taxa_modo?: 'desativado' | 'fixo' | 'por_km';
  taxa_km?: number;
  horario?: { abre: string; fecha: string };
  pagamentos?: string[];
  cores?: Record<string, string>;
  categorias: unknown;
};

function montar(slug: string, dados: JsonCliente): Cliente {
  const agora = new Date().toISOString();
  return {
    id: `demo-${slug}`,
    slug,
    nome: dados.nome,
    slogan: dados.slogan ?? null,
    pacote: dados.pacote,
    status: dados.status,
    teste_ate: null,
    manutencao: false,
    splash: dados.splash ?? true,
    banners: (dados.banners as Cliente['banners']) ?? [],
    faixa: dados.faixa ?? null,
    logo: dados.logo ?? null,
    molde: dados.molde ?? null,
    whatsapp: dados.whatsapp,
    instagram: dados.instagram ?? null,
    endereco: dados.endereco ?? null,
    maps_url: null,
    tempo: dados.tempo ?? null,
    taxa: dados.taxa ?? 0,
    taxa_modo: dados.taxa_modo ?? ((dados.taxa ?? 0) > 0 ? 'fixo' : 'desativado'),
    taxa_km: dados.taxa_km ?? 0,
    horario: dados.horario ?? null,
    pagamentos: dados.pagamentos ?? [],
    cores: dados.cores ?? {},
    categorias: dados.categorias as Cliente['categorias'],
    analytics_website_id: null,
    dia_vencimento: 10,
    valor_mensal: null,
    paid_until: null,
    notas: 'Cliente de demonstração',
    published_at: null,
    created_at: agora,
    updated_at: agora,
  };
}

/** Data local em YYYY-MM-DD (sem o deslocamento de fuso do toISOString). */
function iso(data: Date): string {
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${data.getFullYear()}-${mes}-${dia}`;
}

export function semearDemo(): Cliente[] {
  const agora = new Date();
  const umMesAtras = new Date(agora.getFullYear(), agora.getMonth() - 1, 10);
  const daquiVinteDias = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 20);

  const ana = montar('lanchonete-da-ana', lanchonete as unknown as JsonCliente);
  ana.valor_mensal = 149;
  ana.dia_vencimento = 10;
  ana.paid_until = iso(umMesAtras); // em atraso, para testar a cobrança

  const joao = montar('pizzaria-do-joao', pizzaria as unknown as JsonCliente);
  joao.valor_mensal = 249;
  joao.dia_vencimento = 5;
  joao.paid_until = iso(daquiVinteDias); // a vencer

  // Tester em negociação, para a aba Testes ter o que mostrar no modo demo.
  const teste = montar('acai-da-praca', {
    nome: 'Açaí da Praça',
    pacote: 'simples',
    status: 'teste',
    whatsapp: '5511944443333',
    categorias: [
      {
        nome: 'Açaí',
        itens: [
          { nome: 'Açaí 300 ml', desc: 'Com banana e granola', preco: 14 },
          { nome: 'Açaí 500 ml', desc: 'Com morango e leite em pó', preco: 19 },
        ],
      },
    ],
  } as unknown as JsonCliente);
  teste.teste_ate = iso(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 9));

  // Exemplos dos moldes prontos, para testar tema, arte e estrutura no painel.
  const exemplos = [
    montar('chapa-burger', chapa as unknown as JsonCliente),
    montar('forno-da-vila', forno as unknown as JsonCliente),
    montar('tacos-del-fuego', tacos as unknown as JsonCliente),
    montar('pao-da-vila', padoca as unknown as JsonCliente),
    montar('doce-atelie', doce as unknown as JsonCliente),
    montar('casa-manjericao', manjericao as unknown as JsonCliente),
    montar('sakura-sushi', sakura as unknown as JsonCliente),
    montar('beco-do-lanche', beco as unknown as JsonCliente),
    montar('acai-do-norte', acai as unknown as JsonCliente),
    montar('bendita-marmita', marmita as unknown as JsonCliente),
    montar('copao-da-praca', copao as unknown as JsonCliente),
    montar('cafe-da-esquina', cafe as unknown as JsonCliente),
    montar('boteco-do-ze', boteco as unknown as JsonCliente),
    montar('verde-no-prato', verde as unknown as JsonCliente),
  ];

  return [ana, joao, teste, ...exemplos];
}

export function lerDemo(): Cliente[] {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) {
      const semente = semearDemo();
      gravarDemo(semente);
      return semente;
    }
    const dados = JSON.parse(bruto) as Cliente[];
    return Array.isArray(dados) ? dados : semearDemo();
  } catch {
    return semearDemo();
  }
}

export function gravarDemo(clientes: Cliente[]): void {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(clientes));
  } catch {
    // Sem espaço ou modo privado: o painel segue funcionando na sessão.
  }
}

export function resetarDemo(): Cliente[] {
  const semente = semearDemo();
  gravarDemo(semente);
  return semente;
}

/* -------------------------------------------------------------------------- */
/* Pagamentos (Fase 3)                                                        */
/* -------------------------------------------------------------------------- */

const CHAVE_PAGAMENTOS = 'flowize:demo:pagamentos:v1';

export function lerPagamentosDemo(): Pagamento[] {
  try {
    const bruto = localStorage.getItem(CHAVE_PAGAMENTOS);
    if (!bruto) return [];
    const dados = JSON.parse(bruto) as Pagamento[];
    return Array.isArray(dados) ? dados : [];
  } catch {
    return [];
  }
}

export function gravarPagamentosDemo(pagamentos: Pagamento[]): void {
  try {
    localStorage.setItem(CHAVE_PAGAMENTOS, JSON.stringify(pagamentos));
  } catch {
    // Sem espaço ou modo privado: o painel segue funcionando na sessão.
  }
}

/* -------------------------------------------------------------------------- */
/* Visitas (Fase 4)                                                           */
/* -------------------------------------------------------------------------- */

/** Ruído estável: o mesmo slug + dia sempre gera o mesmo número. */
function ruido(slug: string, dia: string): number {
  let hash = 2166136261;
  for (const texto of [slug, dia]) {
    for (let i = 0; i < texto.length; i++) {
      hash ^= texto.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
  }
  return (hash >>> 0) / 4294967295;
}

/**
 * Série de visitas inventada, mas estável, para o modo demonstração.
 * O painel real lê a tabela `pageviews`; aqui só queremos ver o gráfico vivo.
 */
export function lerVisitasDemo(dias = 60): Visita[] {
  const lista: Visita[] = [];
  const hoje = new Date();
  hoje.setHours(12, 0, 0, 0);

  for (const cliente of lerDemo()) {
    if (cliente.status === 'inativo') continue;

    const base = cliente.pacote === 'completo' ? 16 : 8;

    for (let i = dias - 1; i >= 0; i--) {
      const data = new Date(hoje);
      data.setDate(data.getDate() - i);
      const dia = paraISO(data);
      const fimDeSemana = data.getDay() === 0 || data.getDay() === 6 ? 1.5 : 1;
      const visitas = Math.round(base * fimDeSemana * (0.55 + ruido(cliente.slug, dia)));

      if (visitas > 0) {
        const iniciados = Math.round(visitas * (0.06 + ruido(cliente.slug + ':i', dia) * 0.08));
        const enviados = Math.round(iniciados * (0.55 + ruido(cliente.slug + ':e', dia) * 0.35));
        lista.push({
          client_id: cliente.id,
          dia,
          visitas,
          pedidos_iniciados: iniciados,
          pedidos_enviados: enviados,
        });
      }
    }
  }

  return lista;
}

/* -------------------------------------------------------------------------- */
/* Leads (Fase 5)                                                             */
/* -------------------------------------------------------------------------- */

const CHAVE_LEADS = 'flowize:demo:leads:v1';

function montarLead(
  id: string,
  dados: Omit<Lead, 'id' | 'created_at' | 'updated_at' | 'client_id'> & { client_id?: string | null },
): Lead {
  const agora = new Date().toISOString();
  return {
    id,
    ...dados,
    client_id: dados.client_id ?? null,
    created_at: agora,
    updated_at: agora,
  };
}

export function semearLeadsDemo(): Lead[] {
  const hoje = hojeISO();

  return [
    montarLead('demo-lead-joao', {
      nome: 'Pizzaria do João',
      telefone: '5511988887777',
      instagram: 'pizzariadojoao',
      maps_url: 'https://maps.google.com/?q=Pizzaria+do+Joao',
      bairro: 'Vila Mariana',
      origem: 'maps',
      etapa: 'cliente',
      proximo_followup: null,
      notas: 'Fechou o pacote completo. Cardápio no ar.',
      client_id: 'demo-pizzaria-do-joao',
    }),
    montarLead('demo-lead-ze', {
      nome: 'Hamburgueria do Zé',
      telefone: '5511977776666',
      instagram: 'hamburgueriadaze',
      maps_url: 'https://maps.google.com/?q=Hamburgueria+do+Ze',
      bairro: 'Pinheiros',
      origem: 'maps',
      etapa: 'contatado',
      proximo_followup: somarDias(hoje, -2),
      notas: 'Pediu para chamar depois do fim de semana.',
      client_id: null,
    }),
    montarLead('demo-lead-acai', {
      nome: 'Açaí da Praça',
      telefone: null,
      instagram: 'acaidapraca',
      maps_url: null,
      bairro: 'Butantã',
      origem: 'instagram',
      etapa: 'novo',
      proximo_followup: somarDias(hoje, 1),
      notas: 'Perfil com 4 mil seguidores, sem link na bio.',
      client_id: null,
    }),
    montarLead('demo-lead-nonna', {
      nome: 'Cantina da Nonna',
      telefone: '5511966665555',
      instagram: null,
      maps_url: 'https://maps.google.com/?q=Cantina+da+Nonna',
      bairro: 'Bela Vista',
      origem: 'indicacao',
      etapa: 'negociando',
      proximo_followup: somarDias(hoje, 4),
      notas: 'Indicação da Ana. Quer o pacote simples.',
      client_id: null,
    }),
    montarLead('demo-lead-pao', {
      nome: 'Padaria Pão Quente',
      telefone: '5511955554444',
      instagram: null,
      maps_url: 'https://maps.google.com/?q=Padaria+Pao+Quente',
      bairro: 'Moema',
      origem: 'maps',
      etapa: 'perdido',
      proximo_followup: null,
      notas: 'Já usa um sistema de marketplace e não quis trocar.',
      client_id: null,
    }),
  ];
}

export function lerLeadsDemo(): Lead[] {
  try {
    const bruto = localStorage.getItem(CHAVE_LEADS);
    if (!bruto) {
      const semente = semearLeadsDemo();
      gravarLeadsDemo(semente);
      return semente;
    }
    const dados = JSON.parse(bruto) as Lead[];
    return Array.isArray(dados) ? dados : semearLeadsDemo();
  } catch {
    return semearLeadsDemo();
  }
}

export function gravarLeadsDemo(leads: Lead[]): void {
  try {
    localStorage.setItem(CHAVE_LEADS, JSON.stringify(leads));
  } catch {
    // Sem espaço ou modo privado: o painel segue funcionando na sessão.
  }
}

/* -------------------------------------------------------------------------- */
/* Scripts de prospecção                                                      */
/* -------------------------------------------------------------------------- */

const CHAVE_SCRIPTS = 'flowize:demo:scripts:v1';

export function semearScriptsDemo(): ScriptProspeccao[] {
  const agora = new Date().toISOString();
  return (scriptsProspeccao as ScriptEntrada[]).map((script) => ({
    ...script,
    id: `demo-script-${script.slug}`,
    created_at: agora,
    updated_at: agora,
  }));
}

export function lerScriptsDemo(): ScriptProspeccao[] {
  try {
    const bruto = localStorage.getItem(CHAVE_SCRIPTS);
    if (!bruto) {
      const semente = semearScriptsDemo();
      gravarScriptsDemo(semente);
      return semente;
    }
    const dados = JSON.parse(bruto) as ScriptProspeccao[];
    return Array.isArray(dados) ? dados : semearScriptsDemo();
  } catch {
    return semearScriptsDemo();
  }
}

export function gravarScriptsDemo(scripts: ScriptProspeccao[]): void {
  try {
    localStorage.setItem(CHAVE_SCRIPTS, JSON.stringify(scripts));
  } catch {
    // Sem espaço ou modo privado: o painel segue funcionando na sessão.
  }
}
