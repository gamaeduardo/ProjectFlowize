import { normalizarBusca } from '../lib/busca';

const CHAVE = 'flowize:busca:';
const MAX = 5;

/**
 * Busca client-side: filtra os elementos marcados com `data-busca-item`,
 * esconde seções vazias e guarda as últimas buscas no localStorage.
 */
export function iniciarBusca() {
  const form = document.querySelector<HTMLFormElement>('[data-busca]');
  if (!form) return;

  const raiz = form.closest<HTMLElement>('[data-busca-slug]');
  const slug = raiz?.dataset.buscaSlug || 'menu';
  const input = form.querySelector<HTMLInputElement>('input[type="search"]');
  const limpar = form.querySelector<HTMLButtonElement>('.flow-busca-limpar');
  const histEl = raiz?.querySelector<HTMLElement>('.flow-busca-hist');
  const vazio = raiz?.querySelector<HTMLElement>('.flow-busca-vazio');
  if (!input || !limpar || !histEl || !vazio) return;

  const itens = Array.from(document.querySelectorAll<HTMLElement>('[data-busca-item]'));
  const secoes = Array.from(document.querySelectorAll<HTMLElement>('[data-busca-secao]'));
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-busca-link]'));
  const chave = CHAVE + slug;

  function lerHistorico(): string[] {
    try {
      const bruto = localStorage.getItem(chave);
      if (!bruto) return [];
      const lista = JSON.parse(bruto) as unknown;
      if (!Array.isArray(lista)) return [];
      return lista
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .slice(0, MAX);
    } catch {
      return [];
    }
  }

  function gravarHistorico(lista: string[]) {
    try {
      localStorage.setItem(chave, JSON.stringify(lista.slice(0, MAX)));
    } catch {
      // Modo privado: a busca segue funcionando sem histórico.
    }
  }

  function lembrar(termo: string) {
    const limpo = termo.trim();
    if (!limpo) return;
    const normalizado = normalizarBusca(limpo);
    const lista = lerHistorico().filter((item) => normalizarBusca(item) !== normalizado);
    gravarHistorico([limpo, ...lista]);
  }

  function aplicar(termo: string) {
    const busca = normalizarBusca(termo);
    let total = 0;

    for (const item of itens) {
      const encontrado = !busca || (item.dataset.texto ?? '').includes(busca);
      item.hidden = !encontrado;
      if (encontrado) total++;
    }

    for (const secao of secoes) {
      const visiveis = secao.querySelectorAll<HTMLElement>('[data-busca-item]:not([hidden])').length;
      secao.hidden = busca !== '' && visiveis === 0;
    }

    for (const link of links) {
      const alvo = link.getAttribute('href');
      if (!alvo?.startsWith('#')) continue;
      const secao = document.getElementById(alvo.slice(1));
      if (secao) link.hidden = Boolean(busca) && secao.hidden;
    }

    vazio.hidden = !busca || total > 0;
    limpar.hidden = !termo;
  }

  function renderHistorico() {
    const lista = lerHistorico();
    histEl.replaceChildren();
    if (!lista.length) {
      histEl.hidden = true;
      return;
    }

    const rotulo = document.createElement('span');
    rotulo.className = 'flow-busca-hist-rotulo';
    rotulo.textContent = 'Buscas recentes';
    histEl.append(rotulo);

    for (const termo of lista) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'flow-busca-chip';
      chip.textContent = termo;
      chip.addEventListener('click', () => {
        input.value = termo;
        aplicar(termo);
        lembrar(termo);
        histEl.hidden = true;
        input.focus();
      });
      histEl.append(chip);
    }

    const apagar = document.createElement('button');
    apagar.type = 'button';
    apagar.className = 'flow-busca-chip limpar';
    apagar.textContent = 'Limpar';
    apagar.addEventListener('click', () => {
      gravarHistorico([]);
      histEl.hidden = true;
    });
    histEl.append(apagar);

    histEl.hidden = false;
  }

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    lembrar(input.value);
    aplicar(input.value);
    histEl.hidden = true;
    input.blur();
  });

  input.addEventListener('input', () => {
    aplicar(input.value);
    if (input.value) histEl.hidden = true;
    else renderHistorico();
  });

  input.addEventListener('focus', () => {
    if (!input.value) renderHistorico();
    else histEl.hidden = true;
  });

  input.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Escape') return;
    input.value = '';
    aplicar('');
    renderHistorico();
  });

  limpar.addEventListener('click', () => {
    input.value = '';
    aplicar('');
    renderHistorico();
    input.focus();
  });

  document.addEventListener('click', (evento) => {
    if (raiz && !raiz.contains(evento.target as Node)) histEl.hidden = true;
  });

  aplicar('');
}
