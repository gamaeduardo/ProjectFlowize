import { criarCalculadoraEntrega, modoDeEntrega } from '../lib/entrega';
import { esc, estaAberto, money } from '../lib/format';
import { registrarPedido, track } from '../lib/track';

type Opcao = { id: number; nome: string; preco: number };
type Adicional = { nome: string; preco: number };

type Item = {
  nome: string;
  desc?: string;
  ops: Opcao[];
  i: number;
  esgotado?: boolean;
  adicionais?: Adicional[];
};

type Dados = {
  pacote: 'simples';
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

export function iniciarSimples() {
  const el = document.getElementById('menu-data');
  if (!el) return;

  const dados = JSON.parse(el.textContent || '{}') as Dados;
  const { itens, todos } = dados;
  const taxaFixa = Number(dados.taxa || 0);
  const modoFrete = modoDeEntrega({ taxa: taxaFixa, taxa_modo: dados.taxaModo });

  const statusEl = $('#statusLoja');
  if (statusEl && dados.horario) {
    const aberto = estaAberto(dados.horario);
    statusEl.textContent = aberto
      ? `Aberto até ${dados.horario.fecha}`
      : `Fechado · abre às ${dados.horario.abre}`;
    statusEl.classList.toggle('on', aberto);
    statusEl.classList.toggle('off', !aberto);
  }

  const carrinho: Linha[] = [];
  const form = $('#form') as HTMLFormElement;
  const dlg = $('#dlg') as HTMLDialogElement;
  const dItem = $('#dItem') as HTMLDialogElement;
  let pedidoIniciado = false;

  const precoUnitario = (linha: Linha) =>
    itens[linha.id].preco +
    linha.adicionais.reduce((soma, adicional) => soma + adicional.preco, 0);
  const precoLinha = (linha: Linha) => precoUnitario(linha) * linha.qtd;
  const subtotal = () => carrinho.reduce((soma, linha) => soma + precoLinha(linha), 0);
  const totalItens = () => carrinho.reduce((soma, linha) => soma + linha.qtd, 0);

  const calculadora = criarCalculadoraEntrega({
    modo: modoFrete,
    taxaFixa,
    taxaKm: Number(dados.taxaKm || 0),
    enderecoLoja: dados.enderecoLoja,
  });

  const ehEntrega = () => {
    const marcado = form.querySelector<HTMLInputElement>('input[name="modo"]:checked');
    return (marcado?.value || 'Entrega') === 'Entrega';
  };

  /* Item */
  let atual: Item | undefined;
  let selecionada = 0;
  let quantidade = 1;
  const adicionaisSel = new Set<number>();

  const precoAtual = () => {
    const base = itens[selecionada]?.preco ?? 0;
    const extras = [...adicionaisSel].reduce(
      (soma, indice) => soma + (atual?.adicionais?.[indice]?.preco ?? 0),
      0,
    );
    return (base + extras) * quantidade;
  };

  function atualizarItem() {
    const qn = $('#iQtd');
    const preco = $('#iPreco');
    if (qn) qn.textContent = String(quantidade);
    if (preco) preco.textContent = money(precoAtual());
  }

  function abrir(item: Item, opId?: number) {
    if (item.esgotado || item.ops.length === 0) return;
    if (!dItem) return;

    atual = item;
    selecionada = opId ?? item.ops[0].id;
    quantidade = 1;
    adicionaisSel.clear();

    const nome = $('#iNome');
    const desc = $('#iDesc');
    const obs = $('#iObs') as HTMLTextAreaElement | null;
    const ops = $('#iOps');
    const add = $('#iAdd');

    if (nome) nome.textContent = item.nome;
    if (desc) desc.textContent = item.desc || '';
    if (obs) obs.value = '';
    if (ops) {
      ops.innerHTML =
        item.ops.length > 1
          ? item.ops
              .map(
                (op) =>
                  `<label class="op"><input type="radio" name="op" value="${op.id}" ${
                    op.id === selecionada ? 'checked' : ''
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
    dItem.showModal();
  }

  $('#iOps')?.addEventListener('change', (evento) => {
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

  $('#iMenos')?.addEventListener('click', () => {
    quantidade = Math.max(1, quantidade - 1);
    atualizarItem();
  });
  $('#iMais')?.addEventListener('click', () => {
    quantidade++;
    atualizarItem();
  });
  $('#fItem')?.addEventListener('click', () => dItem?.close());

  dItem?.addEventListener('click', (evento) => {
    if (evento.target === dItem) dItem.close();
  });

  $('#iConfirmar')?.addEventListener('click', () => {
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

    dItem?.close();
    render();
  });

  function render() {
    const quantidadeTotal = totalItens();
    const vazio = quantidadeTotal === 0;
    const entregaSelecionada = ehEntrega();
    const frete = calculadora.resultado();

    const barra = $('#barra');
    if (barra) barra.classList.toggle('on', !vazio);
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
    if (endBox) endBox.hidden = !entregaSelecionada;
    const campoEnd = form.elements.namedItem('end') as HTMLInputElement | null;
    if (campoEnd) campoEnd.required = entregaSelecionada;

    // Some só quando a entrega é fixa e gratuita; "a combinar" continua visível.
    const mostrarEntrega = entregaSelecionada && !(modoFrete === 'fixo' && taxaFixa <= 0);
    const entregaBox = $('#tEntBox');
    if (entregaBox) entregaBox.hidden = !mostrarEntrega;

    // Só cobra a entrega quando o pedido é de entrega; na retirada, zero.
    const total = subtotal() + (entregaSelecionada ? (frete.valor ?? 0) : 0);
    const totalTexto =
      entregaSelecionada && frete.valor === null
        ? `${money(subtotal())} + entrega`
        : money(total);

    const tSub = $('#tSub');
    const tEnt = $('#tEnt');
    const tTot = $('#tTot');
    if (tSub) tSub.textContent = money(subtotal());
    if (tEnt) tEnt.textContent = frete.texto;
    if (tTot) tTot.textContent = totalTexto;

    if (vazio && dlg.open) dlg.close();
  }

  calculadora.aoMudar(render);

  document.addEventListener('click', (evento) => {
    const alvo = (evento.target as Element).closest<HTMLElement>(
      '[data-item],[data-mais],[data-menos]',
    );
    if (!alvo) return;

    if (alvo.dataset.item !== undefined) {
      const item = todos[Number(alvo.dataset.item)];
      const opId = alvo.dataset.op === undefined ? undefined : Number(alvo.dataset.op);
      if (item && !item.esgotado) abrir(item, opId);
      return;
    }
    if (alvo.dataset.mais !== undefined) {
      const linha = carrinho[Number(alvo.dataset.mais)];
      if (linha) {
        linha.qtd++;
        render();
      }
      return;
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

  $('#ver')?.addEventListener('click', () => {
    render();
    dlg.showModal();

    if (!pedidoIniciado && carrinho.length > 0) {
      pedidoIniciado = true;
      track('Pedido iniciado');
      registrarPedido(dados.slug, 'iniciado');
    }
  });
  $('#voltar')?.addEventListener('click', () => dlg.close());

  const campoEnd = form.elements.namedItem('end') as HTMLInputElement | null;
  campoEnd?.addEventListener('input', () => calculadora.atualizar(campoEnd.value));

  form.addEventListener('change', () => {
    if (ehEntrega()) calculadora.atualizar(campoEnd?.value ?? '');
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

    const entregaSelecionada = ehEntrega();
    const frete = calculadora.resultado();
    const total = subtotal() + (entregaSelecionada ? (frete.valor ?? 0) : 0);
    const nome = (form.elements.namedItem('nome') as HTMLInputElement).value.trim();
    const endereco = (form.elements.namedItem('end') as HTMLInputElement).value.trim();
    const pagamento = (form.elements.namedItem('pag') as HTMLSelectElement).value;
    const obs = (form.elements.namedItem('obs') as HTMLTextAreaElement).value.trim();

    const linhaEntrega = !entregaSelecionada
      ? ''
      : frete.valor === null
        ? `Entrega: a combinar${frete.detalhe ? ` (${frete.detalhe})` : ''}`
        : `Entrega: ${money(frete.valor)}${frete.detalhe ? ` (${frete.detalhe})` : ''}`;
    const totalTexto =
      entregaSelecionada && frete.valor === null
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
      entregaSelecionada ? `Endereço: ${endereco}` : 'Retirada',
      `Pagamento: ${pagamento}`,
      obs ? `Obs: ${obs}` : '',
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
