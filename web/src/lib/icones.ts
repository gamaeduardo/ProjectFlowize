import { normalizarBusca } from './busca';

/**
 * Ícones de linha para categorias sem foto. São desenhados no mesmo estilo
 * (traço de 1.6, sem preenchimento) para não depender de banco de imagens.
 */
const ICONES = {
  destaque:
    '<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.6 9.6l5.8-.8Z"/>',
  bebida:
    '<path d="M6 8h12l-1.3 11.2a2 2 0 0 1-2 1.8H9.3a2 2 0 0 1-2-1.8Z"/><path d="M6.5 12h11"/><path d="M14 8l2-4"/>',
  cafe:
    '<path d="M5 9h11v4.5A5.5 5.5 0 0 1 10.5 19h-1A5.5 5.5 0 0 1 4 13.5V10a1 1 0 0 1 1-1Z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 5.5c-.8-1.2.8-1.8 0-3M11.5 5.5c-.8-1.2.8-1.8 0-3"/>',
  cerveja:
    '<path d="M7 5h9l-1 15H8Z"/><path d="M7 5V3.5h9V5"/><path d="M16 9h2a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M9.5 9.5h4M9.5 13h4M9.5 16.5h3"/>',
  doce:
    '<path d="M4 20h16"/><path d="M5 20v-6l7-4 7 4v6"/><path d="M5 14c1.4-1.4 2.8-1.4 4.2 0 1.4 1.4 2.8 1.4 4.2 0 1.4-1.4 2.8-1.4 4.2 0"/><path d="M12 10V6"/><path d="M12 4.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z"/>',
  pizza:
    '<path d="M12 3l9 17-9-3-9 3Z"/><path d="M8.5 12.5h.01M12 10.5h.01M15.5 12.5h.01M10.5 16h.01M13.5 16h.01"/>',
  burger:
    '<path d="M4 10c0-3.3 3.6-6 8-6s8 2.7 8 6Z"/><path d="M4 13h16"/><path d="M4 16h16c0 2.2-1.8 4-4 4H8c-2.2 0-4-1.8-4-4Z"/><path d="M8 7.5h.01M12 6.5h.01M16 7.5h.01"/>',
  sushi:
    '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M6.5 6.5l11 11"/><path d="M9 5.5c1.5-1 4.5-1 6 0"/>',
  salada:
    '<path d="M4 12h16c0 4.4-3.6 8-8 8s-8-3.6-8-8Z"/><path d="M12 12c-1-4 1-7 4-8 0 3-1 6-4 8Z"/><path d="M12 12c1-3 3-5 6-5 0 3-2 5-6 5Z"/><path d="M8 9c-1-2-1-4 0-6 2 1 3 3 2 5"/>',
  prato:
    '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2"/>',
  porcao:
    '<path d="M4 13h16c0 4-3.6 7-8 7s-8-3-8-7Z"/><path d="M8 9c-.7-1.2.7-1.8 0-3M12 9c-.7-1.2.7-1.8 0-3M16 9c-.7-1.2.7-1.8 0-3"/>',
  acai:
    '<path d="M7 8h10l-1 11a2 2 0 0 1-2 1.8H10a2 2 0 0 1-2-1.8Z"/><path d="M6.5 8h11"/><path d="M15 8l2-5"/><path d="M9 12h.01M13 12h.01M11 15h.01M15 15h.01"/>',
  pao:
    '<path d="M4 13c0-4 3.6-7 8-7s8 3 8 7c0 3-2 5-5 5H9c-3 0-5-2-5-5Z"/><path d="M8 8.5l-1.5 3M12 7.5l-1.5 3M16 8.5l-1.5 3"/>',
  taco:
    '<path d="M4 7c0 8 3.5 13 8 13s8-5 8-13c0-1.2-1-2-2.2-2H6.2C5 5 4 5.8 4 7Z"/><path d="M7 8h10c-.6 3-2.6 4.5-5 4.5S7.6 11 7 8Z"/><path d="M9 8.5h.01M12 7.5h.01M15 8.5h.01"/>',
  carne:
    '<path d="M14 5c3 0 5 2 5 5 0 4-3 7-7 7-3 0-5-2-5-5 0-4 3-7 7-7Z"/><path d="M7 16l-3 3"/><path d="M11 8.5a4 4 0 0 1 4 4"/>',
  peixe:
    '<path d="M3 12s3-5 8-5 7 3 10 5c-3 2-5 5-10 5s-8-5-8-5Z"/><path d="M16 9.5l4-2v9l-4-2"/><circle cx="9" cy="11.5" r=".8"/>',
  sopa:
    '<path d="M4 12h16c0 4.4-3.6 8-8 8s-8-3.6-8-8Z"/><path d="M8 8c-.7-1.2.7-1.8 0-3M12 8c-.7-1.2.7-1.8 0-3M16 8c-.7-1.2.7-1.8 0-3"/><path d="M9 16h6"/>',
  combo:
    '<path d="M4 8h16v11H4Z"/><path d="M4 8l2-4h12l2 4"/><path d="M9 12h6"/>',
  padrao:
    '<path d="M6 3v18M6 8h4a3 3 0 0 0 0-6H6"/><path d="M18 3v18M18 12c-2.8 0-5-2.2-5-5s2.2-4 5-4Z"/>',
} as const;

type TipoIcone = keyof typeof ICONES;

const REGRAS: Array<[TipoIcone, string[]]> = [
  ['destaque', ['destaque', 'mais pedido', 'popular']],
  ['acai', ['acai', 'sorvete', 'gelo', 'milkshake', 'shake']],
  ['cafe', ['cafe', 'cafeteria', 'expresso', 'capuccino']],
  ['cerveja', ['cerveja', 'chopp', 'chope', 'drink', 'coquetel']],
  ['bebida', ['bebida', 'suco', 'refrigerante', 'agua', 'vinho', 'copo']],
  ['sushi', ['sushi', 'oriental', 'japa', 'temaki', 'sashimi']],
  ['pizza', ['pizza', 'calzone', 'esfiha']],
  ['burger', ['burger', 'hamburguer', 'lanche', 'sanduiche', 'sanduba', 'hot dog']],
  ['taco', ['taco', 'mexican', 'burrito', 'nachos']],
  ['pao', ['pao', 'padaria', 'paes', 'croissant', 'baguete']],
  ['doce', ['doce', 'bolo', 'sobremesa', 'confeitaria', 'brigadeiro', 'torta']],
  ['salada', ['salada', 'vegano', 'vegetariano', 'verde', 'saudavel', 'fit']],
  ['sopa', ['sopa', 'caldo', 'creme']],
  ['carne', ['carne', 'churrasco', 'frango', 'costela', 'espeto', 'grelhado']],
  ['peixe', ['peixe', 'frutos do mar', 'camarao']],
  ['porcao', ['porcao', 'petisco', 'petiscos', 'entrada', 'aperitivo']],
  ['combo', ['combo', 'kit', 'promocao', 'familia']],
  ['prato', ['prato', 'marmita', 'almoco', 'executivo', 'refeicao', 'massa', 'macarrao']],
];

function svg(conteudo: string): string {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${conteudo}</svg>`;
}

/** Ícone de linha escolhido pelo nome da categoria. */
export function iconeCategoria(nome: string): string {
  const texto = normalizarBusca(nome);
  for (const [tipo, palavras] of REGRAS) {
    if (palavras.some((palavra) => texto.includes(palavra))) return svg(ICONES[tipo]);
  }
  return svg(ICONES.padrao);
}

/** Estrela usada no atalho de “Mais pedidos”. */
export function iconeDestaque(): string {
  return svg(ICONES.destaque);
}
