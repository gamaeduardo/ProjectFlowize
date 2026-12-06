/** O preview do playground é só demonstração: não pode contar visita nem pedido. */
function noPlayground(): boolean {
  return Boolean((window as unknown as { __FLOWIZE_PLAYGROUND__?: boolean }).__FLOWIZE_PLAYGROUND__);
}

/** Envia um evento para o Umami, sem quebrar a página se ele não estiver carregado. */
export function track(evento: string) {
  if (noPlayground()) return;
  try {
    const umami = (window as unknown as { umami?: { track: (nome: string) => void } }).umami;
    umami?.track(evento);
  } catch {
    /* analytics é opcional */
  }
}

export type TipoPedido = 'iniciado' | 'enviado';

/**
 * Conta pedido no contador próprio do Supabase.
 *
 * O painel não consulta a API do Umami (o plano Hobby não tem), então o funil
 * do teste vive em `pageviews`. Silencioso: sem credenciais, sem rede ou em
 * automação, simplesmente não conta.
 */
export function registrarPedido(slug: string, tipo: TipoPedido) {
  if (noPlayground()) return;
  try {
    const url = import.meta.env.PUBLIC_SUPABASE_URL;
    const chave = import.meta.env.PUBLIC_SUPABASE_KEY;
    if (!url || !chave || !slug) return;
    if (navigator.webdriver || navigator.doNotTrack === '1') return;
    if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') return;

    fetch(url.replace(/\/+$/, '') + '/rest/v1/rpc/registrar_pedido', {
      method: 'POST',
      mode: 'cors',
      keepalive: true,
      headers: {
        'content-type': 'application/json',
        apikey: chave,
        authorization: 'Bearer ' + chave,
      },
      body: JSON.stringify({ p_slug: slug, p_tipo: tipo }),
    }).catch(() => {
      /* contador é opcional */
    });
  } catch {
    /* contador é opcional */
  }
}
