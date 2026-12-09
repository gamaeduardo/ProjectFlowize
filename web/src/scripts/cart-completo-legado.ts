/**
 * Carrinho antigo do Completo, mantido para o desenho legado
 * (`components/menu/Completo.astro`), usado quando o cliente Completo ainda
 * não tem molde. As estruturas novas usam `cart-completo.ts`.
 */
import { itemImage } from '../lib/art';
import { criarCalculadoraEntrega, modoDeEntrega } from '../lib/entrega';
import { esc, estaAberto, money } from '../lib/format';
import { registrarPedido, track } from '../lib/track';

type Opcao = { id: number; nome: string; preco: number };
type Adicional = { nome: string; preco: number };

type Item = {
  nome: string;
  desc?: string;
  foto?: string;
  arte?: { tipo: string; cores: string[]; fundo?: string };
  ops: Opcao[];
  i: number;
  esgotado?: boolean;
  etiqueta?: string;
  ingredientes?: string[];
  porcao?: string;
  cor?: string;
  adicionais?: Adicional[];
};

type Dados = {
  pacote: 'completo';
  slug: string;
  nome: string;
  whatsapp: string;
  taxa: number;
  taxaModo?: 'desativado' | 'fixo' | 'por_km';
  taxaKm?: number;
  enderecoLoja?: string;
  horario: { abre: string; fecha: string } | null;
  pagamentos: string[];
  itens: { nome: string; op: string; preco: number }[];
  todos: Item[];
};

type Linha = {
  id: number;
  itemI: number;
  qtd: number;
  obs: string;
  adicionais: Adicional[];
};

const $ = <T extends Element = HTMLElement>(seletor: string) =>
  document.querySelector<T>(seletor);

export function iniciarCompleto() {
  const el = document.getElementById('menu-data');
  if (!el) return;

  const dados = JSON.parse(el.textContent || '{}') as Dados;
  const { itens, todos, taxa: taxaEntrega } = dados;
  const modoFrete = modoDeEntrega({ taxa: taxaEntrega, taxa_modo: dados.taxaModo });
  const calculadora = criarCalculadoraEntrega({
    modo: modoFrete,
    taxaFixa: taxaEntrega,
    taxaKm: Number(dados.taxaKm || 0),
    enderecoLoja: dados.enderecoLoja,
  });

  const statusEl = $('#statusLoja');
  if (statusEl && dados.horario) {
    const aberto = estaAberto(dados.horario);
    statusEl.textContent = aberto
      ? `Aberto até ${dados.horario.fecha}`
      : `Fechado · abre às ${dados.horario.abre}`;
    // Mantém a classe base (`status` em algumas estruturas) e só alterna o estado.
    statusEl.classList.toggle('on', aberto);
    statusEl.classList.toggle('off', !aberto);
  }

  const carrinho: Linha[] = [];
  let pedidoIniciado = false;
  const precoUnitario = (linha: Linha) =>
    itens[linha.id].preco +
    linha.adicionais.reduce((soma, adicional) => soma + adicional.preco, 0);
  const precoLinha = (linha: Linha) => precoUnitario(linha) * linha.qtd;
  const subtotal = () => carrinho.reduce((soma, linha) => soma + precoLinha(linha), 0);

  /* Parallax leve no herói */
  const hero = $('#hero');
  let tick = 0;
  if (hero && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    addEventListener(
      'scroll',
      () => {
        if (tick) return;
        tick = 1;
        requestAnimationFrame(() => {
          const y = Math.min(scrollY, 320);
          hero.style.transform = `translate3d(0,${y * 0.3}px,0) rotate(${y * 0.05}deg)`;
          tick = 0;
        });
      },
      { passive: true },
    );
  }

  /* Item */
  let atual: Item | undefined;
  let selecionada = 0;
  let quantidade = 1;
  const adicionaisSel = new Set<number>();

  const dI = $('#dI') as HTMLDialogElement;
  const dC = $('#dC') as HTMLDialogElement;
  const form = $('#form') as HTMLFormElement;

  const precoAtual = () => {
    const base = itens[selecionada]?.preco ?? 0;
    const extras = [...adicionaisSel].reduce(
      (soma, indice) => soma + (atual?.adicionais?.[indice]?.preco ?? 0),
      0,
    );
    return (base + extras) * quantidade;
  };

  const atualizarItem = () => {
    const qn = $('#qn');
    const aP = $('#aP');
    if (qn) qn.textContent = String(quantidade);
    if (aP) aP.textContent = money(precoAtual());
  };

  function abrir(item: Item) {
    // Esgotado continua visível no cardápio, mas não abre pedido.
    if (item.esgotado || item.ops.length === 0) return;

    atual = item;
    selecionada = item.ops[0].id;
    quantidade = 1;
    adicionaisSel.clear();

    const art = $('#iArt');
    const nome = $('#iNome');
    const desc = $('#iDesc');
    const obs = $('#iObs') as HTMLTextAreaElement | null;
    const ops = $('#iOps');
    const add = $('#iAdd');
    const ficha = $('#iFicha');
    const ing = $('#iIng');
    const por = $('#iPor');

    if (art) {
      art.innerHTML = itemImage(item);
      art.style.background = item.cor || '';
    }
    if (nome) nome.textContent = item.nome;
    if (desc) desc.textContent = item.desc || '';
    if (obs) obs.value = '';
    if (ing)
      ing.innerHTML = item.ingredientes?.length
        ? `<b>Ingredientes:</b> ${item.ingredientes.map(esc).join(' · ')}`
        : '';
    if (por) por.innerHTML = item.porcao ? `<b>Porção:</b> ${esc(item.porcao)}` : '';
    if (ficha) ficha.hidden = !(item.ingredientes?.length || item.porcao);
    if (ops) {
      ops.innerHTML =
        item.ops.length > 1
          ? item.ops
              .map(
                (op, indice) =>
                  `<label class="op"><input type="radio" name="op" value="${op.id}" ${
                    indice ? '' : 'checked'
                  }><span>${esc(op.nome)}</span><b>${money(op.preco)}</b></label>`,
              )
              .join('')
          : '';
    }
    if (add) {
      add.innerHTML = item.adicionais?.length
        ? '<p class="add-rotulo">Incrementos</p>' +
          item.adicionais
            .map(
              (adicional, indice) =>
                `<label class="op add"><input type="checkbox" value="${indice}"><span>${esc(
                  adicional.nome,
                )}</span><b>+ ${money(adicional.preco)}</b></label>`,
            )
            .join('')
        : '';
    }

    atualizarItem();
    dI.showModal();
  }

  const opsEl = $('#iOps');
  opsEl?.addEventListener('change', (evento) => {
    selecionada = Number((evento.target as HTMLInputElement).value);
    atualizarItem();
  });

  $('#iAdd')?.addEventListener('change', (evento) => {
    const input = evento.target as HTMLInputElement;
    if (input.type !== 'checkbox') return;
    const indice = Number(input.value);
    if (input.checked) adicionaisSel.add(indice);
    else adicionaisSel.delete(indice);
    atualizarItem();
  });

  $('#m')?.addEventListener('click', () => {
    quantidade = Math.max(1, quantidade - 1);
    atualizarItem();
  });
  $('#M')?.addEventListener('click', () => {
    quantidade++;
    atualizarItem();
  });
  $('#fI')?.addEventListener('click', () => dI.close());

  $('#add')?.addEventListener('click', () => {
    if (!atual || atual.esgotado) return;
    const item = atual;
    const obs = (($('#iObs') as HTMLTextAreaElement | null)?.value || '').trim();
    const adicionais = [...adicionaisSel]
      .sort((a, b) => a - b)
      .map((indice) => item.adicionais?.[indice])
      .filter((adicional): adicional is Adicional => Boolean(adicional));

    const assinatura = (linha: Linha) =>
      `${linha.id}|${linha.obs}|${linha.adicionais.map((a) => a.nome).join('+')}`;
    const alvo = `${selecionada}|${obs}|${adicionais.map((a) => a.nome).join('+')}`;
    const existente = carrinho.find((linha) => assinatura(linha) === alvo);

    if (existente) existente.qtd += quantidade;
    else carrinho.push({ id: selecionada, itemI: item.i, qtd: quantidade, obs, adicionais });

    dI.close();
    render();
  });

  document.addEventListener('click', (evento) => {
    const alvo = (evento.target as Element).closest<HTMLElement>(
      '[data-i],[data-mais],[data-menos]',
    );
    if (!alvo) return;

    if (alvo.dataset.i !== undefined) {
      const item = todos[Number(alvo.dataset.i)];
      if (item && !item.esgotado) abrir(item);
    }
    if (alvo.dataset.mais !== undefined) {
      const linha = carrinho[Number(alvo.dataset.mais)];
      if (linha) {
        linha.qtd++;
        render();
      }
    }
    if (alvo.dataset.menos !== undefined) {
      const indice = Number(alvo.dataset.menos);
      const linha = carrinho[indice];
      if (!linha) return;
      linha.qtd--;
      if (linha.qtd < 1) carrinho.splice(indice, 1);
      render();
    }
  });

  dI.addEventListener('click', (evento) => {
    if (evento.target === dI) dI.close();
  });
  dC.addEventListener('click', (evento) => {
    if (evento.target === dC) dC.close();
  });

  /* Carrinho */
  const ehEntrega = () => {
    const marcado = form.querySelector<HTMLInputElement>('input[name="modo"]:checked');
    return (marcado?.value || 'Entrega') === 'Entrega';
  };

  function render() {
    const quantidadeTotal = carrinho.reduce((soma, linha) => soma + linha.qtd, 0);
    const entrega = ehEntrega();
    const frete = calculadora.resultado();
    // Só cobra a entrega quando o pedido é de entrega; na retirada, zero.
    const totalGeral = subtotal() + (entrega ? (frete.valor ?? 0) : 0);
    const totalTexto =
      entrega && frete.valor === null ? `${money(subtotal())} + entrega` : money(totalGeral);
    // Some só quando a entrega é fixa e gratuita; "a combinar" continua visível.
    const mostrarEntrega = entrega && !(modoFrete === 'fixo' && taxaEntrega <= 0);

    const barra = $('#barra');
    if (barra) barra.classList.toggle('on', quantidadeTotal > 0);
    const qtdTxt = $('#qtdTxt');
    const subTxt = $('#subTxt');
    if (qtdTxt) qtdTxt.textContent = `Ver pedido (${quantidadeTotal})`;
    if (subTxt) subTxt.textContent = money(subtotal());

    const lista = $('#lista');
    if (lista) {
      lista.innerHTML = carrinho
        .map((linha, indice) => {
          const item = itens[linha.id];
          const extras = linha.adicionais.length
            ? `<br><small class="extras">+ ${linha.adicionais
                .map((adicional) => esc(adicional.nome))
                .join(' · ')}</small>`
            : '';
          const obs = linha.obs ? ` · ${esc(linha.obs)}` : '';
          return `<div class="linha"><span>${esc(item.nome)} ${esc(item.op)}${extras}<br><small>${money(
            precoUnitario(linha),
          )}${obs}</small></span><span class="qtd"><button type="button" data-menos="${indice}" aria-label="Diminuir">−</button><b>${
            linha.qtd
          }</b><button type="button" data-mais="${indice}" aria-label="Aumentar">+</button></span></div>`;
        })
        .join('');
    }

    const endBox = $('#endBox');
    if (endBox) endBox.hidden = !entrega;
    const campoEnd = form.elements.namedItem('end') as HTMLInputElement | null;
    if (campoEnd) campoEnd.required = entrega;

    const entregaBox = $('#tEB');
    if (entregaBox) entregaBox.hidden = !mostrarEntrega;

    const tS = $('#tS');
    const tE = $('#tE');
    const tT = $('#tT');
    if (tS) tS.textContent = money(subtotal());
    if (tE) tE.textContent = frete.texto;
    if (tT) tT.textContent = totalTexto;

    if (!quantidadeTotal && dC.open) dC.close();
  }

  $('#ver')?.addEventListener('click', () => {
    render();
    dC.showModal();

    if (!pedidoIniciado && carrinho.length > 0) {
      pedidoIniciado = true;
      track('Pedido iniciado');
      registrarPedido(dados.slug, 'iniciado');
    }
  });
  $('#vC')?.addEventListener('click', () => dC.close());

  const campoEndereco = form.elements.namedItem('end') as HTMLInputElement | null;
  campoEndereco?.addEventListener('input', () =>
    calculadora.atualizar(campoEndereco.value),
  );

  calculadora.aoMudar(render);

  form.addEventListener('change', () => {
    if (ehEntrega()) calculadora.atualizar(campoEndereco?.value ?? '');
    render();
  });

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();

    const linhas = carrinho.map((linha) => {
      const item = itens[linha.id];
      const extras = linha.adicionais.length
        ? `\n   + ${linha.adicionais
            .map((adicional) => `${adicional.nome} (${money(adicional.preco)})`)
            .join(', ')}`
        : '';
      const obs = linha.obs ? `\n   Obs: ${linha.obs}` : '';
      return `${linha.qtd}x ${item.nome}${item.op ? ' ' + item.op : ''} (${money(
        precoUnitario(linha),
      )})${extras}${obs}`;
    });
    const entrega = ehEntrega();
    const frete = calculadora.resultado();
    const total = subtotal() + (entrega ? (frete.valor ?? 0) : 0);
    const nome = (form.elements.namedItem('nome') as HTMLInputElement).value.trim();
    const endereco = (form.elements.namedItem('end') as HTMLInputElement).value.trim();
    const pagamento = (form.elements.namedItem('pag') as HTMLSelectElement).value;
    const linhaEntrega = !entrega
      ? ''
      : frete.valor === null
        ? `Entrega: a combinar${frete.detalhe ? ` (${frete.detalhe})` : ''}`
        : `Entrega: ${money(frete.valor)}${frete.detalhe ? ` (${frete.detalhe})` : ''}`;
    const totalTexto =
      entrega && frete.valor === null
        ? `${money(subtotal())} + entrega a combinar`
        : money(total);

    const mensagem = [
      'Olá! Quero fazer um pedido 🍕',
      '',
      ...linhas,
      '',
      `Subtotal: ${money(subtotal())}`,
      linhaEntrega,
      `Total: ${totalTexto}`,
      '',
      `Nome: ${nome}`,
      entrega ? `Endereço: ${endereco}` : 'Retirada no local',
      `Pagamento: ${pagamento}`,
    ]
      .filter((linha, indice, lista) => linha !== '' || lista[indice - 1] !== '')
      .join('\n');

    track('Pedido enviado');
    registrarPedido(dados.slug, 'enviado');
    window.open(
      `https://wa.me/${dados.whatsapp}?text=${encodeURIComponent(mensagem)}`,
      '_blank',
      'noopener',
    );
  });

  render();
}
