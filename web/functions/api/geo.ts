/**
 * Proxy de geocodificação usado pelo cálculo de entrega por km.
 *
 * O OpenStreetMap/Nominatim não responde com CORS para o navegador, então esta
 * função do Cloudflare Pages faz a consulta no servidor e devolve o JSON com
 * `access-control-allow-origin`. O resultado fica em cache por um dia.
 */

const NOMINATIM = 'https://nominatim.openstreetmap.org/search';
const AGENTE = 'Flowize/1.0 (+https://flowizehub.pages.dev)';

function respostaJson(corpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'cache-control': status === 200 ? 'public, max-age=86400' : 'no-store',
    },
  });
}

function comCors(resposta: Response): Response {
  const headers = new Headers(resposta.headers);
  headers.set('access-control-allow-origin', '*');
  return new Response(resposta.body, {
    status: resposta.status,
    statusText: resposta.statusText,
    headers,
  });
}

export async function onRequestGet(context: { request: Request }): Promise<Response> {
  const url = new URL(context.request.url);
  const endereco = (url.searchParams.get('q') || '').trim().replace(/\s+/g, ' ');

  if (endereco.length < 5) {
    return respostaJson({ erro: 'Informe um endereço com rua, número e cidade.' }, 400);
  }

  const consulta = `${endereco}, Brasil`;
  const chaveUrl = new URL(url);
  chaveUrl.search = `?q=${encodeURIComponent(consulta.toLowerCase())}`;
  const chave = new Request(chaveUrl.toString());
  const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;

  if (cache) {
    const salvo = await cache.match(chave);
    if (salvo) return comCors(salvo);
  }

  const nominatim = new URL(NOMINATIM);
  nominatim.searchParams.set('q', consulta);
  nominatim.searchParams.set('format', 'jsonv2');
  nominatim.searchParams.set('limit', '1');
  nominatim.searchParams.set('countrycodes', 'br');
  nominatim.searchParams.set('accept-language', 'pt-BR');

  let resposta: Response;
  try {
    resposta = await fetch(nominatim, {
      headers: {
        Accept: 'application/json',
        'Accept-Language': 'pt-BR',
        'User-Agent': AGENTE,
      },
    });
  } catch {
    return respostaJson({ erro: 'Não foi possível consultar o endereço agora.' }, 502);
  }

  if (!resposta.ok) {
    return respostaJson({ erro: 'Serviço de endereço indisponível.' }, 502);
  }

  const saida = new Response(await resposta.text(), {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=86400',
    },
  });

  if (cache) {
    try {
      await cache.put(chave, saida.clone());
    } catch {
      // Cache cheio ou indisponível: a consulta ainda funciona sem ele.
    }
  }

  return comCors(saida);
}
