import { money } from './format';
import type { MenuConfig, ModoEntrega } from './schema';

type ConfigEntrega = Pick<MenuConfig, 'taxa' | 'taxa_modo'>;

export type ResultadoEntrega = {
  /** `null` quando o valor só pode ser combinado no atendimento. */
  valor: number | null;
  texto: string;
  detalhe?: string;
  calculando?: boolean;
};

export type CalculadoraEntrega = {
  resultado: () => ResultadoEntrega;
  atualizar: (endereco: string) => void;
  aoMudar: (ouvinte: (resultado: ResultadoEntrega) => void) => void;
};

/** Compatibilidade: cardápios antigos só tinham `taxa`. */
export function modoDeEntrega(cfg: ConfigEntrega): ModoEntrega {
  if (cfg.taxa_modo) return cfg.taxa_modo;
  return (cfg.taxa ?? 0) > 0 ? 'fixo' : 'desativado';
}

/** Texto curto usado no topo do cardápio. */
export function rotuloTaxa(cfg: MenuConfig): string | null {
  const modo = modoDeEntrega(cfg);

  if (modo === 'desativado') return null;

  if (modo === 'por_km') {
    const porKm = cfg.taxa_km ?? 0;
    return porKm > 0 ? `Entrega ${money(porKm)}/km` : 'Entrega a combinar';
  }

  const fixo = cfg.taxa ?? 0;
  return fixo > 0 ? `Entrega ${money(fixo)}` : null;
}

type Coordenada = { lat: number; lon: number };
type ResultadoGeocode = { lat?: string; lon?: string };

const CHAVE_GEO = 'flowize:geo:v1:';
const geoEmAndamento = new Map<string, Promise<Coordenada | null>>();

function lerCoordenada(chave: string): Coordenada | null {
  try {
    const bruto = localStorage.getItem(chave);
    if (!bruto) return null;
    const dado = JSON.parse(bruto) as Partial<Coordenada>;
    if (typeof dado.lat !== 'number' || typeof dado.lon !== 'number') return null;
    return { lat: dado.lat, lon: dado.lon };
  } catch {
    return null;
  }
}

function gravarCoordenada(chave: string, coordenada: Coordenada): void {
  try {
    localStorage.setItem(chave, JSON.stringify(coordenada));
  } catch {
    // Modo privado ou sem espaço: a próxima visita consulta de novo.
  }
}

/**
 * Geocodificação gratuita do OpenStreetMap, via proxy `/api/geo` (o Nominatim
 * não responde com CORS para o navegador). O resultado fica no localStorage
 * para não repetir a mesma consulta a cada pedido.
 */
async function geocodificar(endereco: string): Promise<Coordenada | null> {
  // O endereço cadastrado usa "·" como separador visual; o geocoder espera vírgulas.
  const consulta = endereco
    .replace(/[·•|]/g, ',')
    .replace(/\s+/g, ' ')
    .trim();
  const chave = `${CHAVE_GEO}${consulta.toLowerCase()}`;
  const salva = lerCoordenada(chave);
  if (salva) return salva;

  const emAndamento = geoEmAndamento.get(chave);
  if (emAndamento) return emAndamento;

  const pedido = (async () => {
    try {
      const url = new URL('/api/geo', window.location.origin);
      url.searchParams.set('q', consulta);

      const resposta = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!resposta.ok) return null;

      const lista = (await resposta.json()) as ResultadoGeocode[];
      const primeiro = lista[0];
      const lat = Number(primeiro?.lat);
      const lon = Number(primeiro?.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

      const coordenada = { lat, lon };
      gravarCoordenada(chave, coordenada);
      return coordenada;
    } catch {
      return null;
    } finally {
      geoEmAndamento.delete(chave);
    }
  })();

  geoEmAndamento.set(chave, pedido);
  return pedido;
}

/** Distância em linha reta entre dois pontos, em km. */
export function distanciaKm(a: Coordenada, b: Coordenada): number {
  const raioTerra = 6371;
  const rad = (graus: number) => (graus * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * raioTerra * Math.asin(Math.sqrt(h));
}

function formatarKm(km: number): string {
  return `${km.toFixed(1).replace('.', ',')} km`;
}

/**
 * Calculadora usada pelos carrinhos. No modo fixo/desativado não há consulta
 * externa; no modo por km, o endereço digitado é geocodificado com debounce.
 */
export function criarCalculadoraEntrega(opcoes: {
  modo: ModoEntrega;
  taxaFixa: number;
  taxaKm: number;
  enderecoLoja?: string | null;
}): CalculadoraEntrega {
  const { modo, taxaFixa, taxaKm, enderecoLoja } = opcoes;

  let atual: ResultadoEntrega =
    modo === 'desativado'
      ? {
          valor: null,
          texto: 'A combinar',
          detalhe: 'Taxa cobrada à parte pelo atendente.',
        }
      : modo === 'fixo'
        ? {
            valor: taxaFixa,
            texto: taxaFixa > 0 ? money(taxaFixa) : 'Grátis',
          }
        : { valor: null, texto: 'Informe o endereço' };

  let sequencia = 0;
  let temporizador: number | undefined;
  const ouvintes: Array<(resultado: ResultadoEntrega) => void> = [];

  function notificar() {
    for (const ouvinte of ouvintes) ouvinte(atual);
  }

  async function calcular(endereco: string) {
    if (modo !== 'por_km') return;

    const minha = ++sequencia;
    const limpo = endereco.trim();

    if (!limpo) {
      atual = { valor: null, texto: 'Informe o endereço' };
      notificar();
      return;
    }

    if (!enderecoLoja?.trim()) {
      atual = {
        valor: null,
        texto: 'A combinar',
        detalhe: 'A loja ainda não cadastrou o endereço para calcular.',
      };
      notificar();
      return;
    }

    if (taxaKm <= 0) {
      atual = {
        valor: null,
        texto: 'A combinar',
        detalhe: 'Taxa por km não configurada.',
      };
      notificar();
      return;
    }

    atual = { valor: null, texto: 'Calculando…', calculando: true };
    notificar();

    const [loja, cliente] = await Promise.all([
      geocodificar(enderecoLoja),
      geocodificar(limpo),
    ]);

    // Uma resposta antiga não pode sobrescrever um endereço mais recente.
    if (minha !== sequencia) return;

    if (!loja || !cliente) {
      atual = {
        valor: null,
        texto: 'A combinar',
        detalhe: 'Não foi possível localizar o endereço.',
      };
      notificar();
      return;
    }

    const km = distanciaKm(loja, cliente);
    const valor = Math.round(km * taxaKm * 100) / 100;
    atual = {
      valor,
      texto: money(valor),
      detalhe: `Distância aproximada: ${formatarKm(km)}`,
    };
    notificar();
  }

  return {
    resultado: () => atual,
    atualizar(endereco: string) {
      if (modo !== 'por_km') return;
      if (temporizador !== undefined) window.clearTimeout(temporizador);
      temporizador = window.setTimeout(() => {
        temporizador = undefined;
        void calcular(endereco);
      }, 700);
    },
    aoMudar(ouvinte) {
      ouvintes.push(ouvinte);
    },
  };
}
