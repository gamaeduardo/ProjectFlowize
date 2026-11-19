const MAPA: Record<string, string> = {
  textoDestaque: 'tdest',
  superficie: 'sup',
  capa: 'hero',
};

/** Texto legível sobre uma cor de fundo (claro no escuro, escuro no claro). */
export function textoSobre(cor?: string): string {
  if (!cor) return '#fffaf3';
  const hex = cor.trim().replace('#', '');
  const cheio =
    hex.length === 3
      ? hex
          .split('')
          .map((c) => c + c)
          .join('')
      : hex;
  if (!/^[0-9a-f]{6}$/i.test(cheio)) return '#fffaf3';

  const canais = [0, 2, 4].map((i) => {
    const v = parseInt(cheio.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const luminancia = 0.2126 * canais[0] + 0.7152 * canais[1] + 0.0722 * canais[2];
  return luminancia > 0.45 ? '#1d1512' : '#fffaf3';
}

/**
 * Converte as cores do JSON em variáveis CSS. Define tanto o nome original
 * quanto o apelido usado pelos modelos (ex.: textoDestaque e tdest).
 */
export function cssVars(cores?: Record<string, string>): string {
  if (!cores) return '';
  const vars = new Set<string>();
  for (const [chave, valor] of Object.entries(cores)) {
    vars.add(`--${chave}:${valor};`);
    if (MAPA[chave]) vars.add(`--${MAPA[chave]}:${valor};`);
  }
  return [...vars].join('');
}
