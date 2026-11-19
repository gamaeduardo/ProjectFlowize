import type { Arte } from './schema';
import { esc } from './format';

const POSICOES: Array<[number, number]> = [
  [50, 27],
  [69, 37],
  [72, 60],
  [53, 74],
  [31, 66],
  [29, 40],
  [50, 50],
  [41, 36],
  [61, 53],
  [43, 62],
  [58, 30],
  [36, 52],
];

/** Ilustração SVG usada quando o item não tem foto. */
export function artSvg(arte?: Arte): string {
  if (!arte) {
    return '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="100" height="100" fill="#f3efec"/></svg>';
  }

  const cores = arte.cores.length ? arte.cores : ['#ccc'];
  const cor = (indice: number) => cores[indice % cores.length];
  let forma: string;

  if (arte.tipo === 'pizza' || arte.tipo === 'doce') {
    const base = arte.tipo === 'doce' ? '#5a2e1b' : '#f1c04f';
    forma =
      `<circle cx="50" cy="50" r="41" fill="#c98438"/>` +
      `<circle cx="50" cy="50" r="36" fill="${base}"/>` +
      POSICOES.map(
        (p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${4 + (i % 3)}" fill="${cor(i)}"/>`,
      ).join('') +
      '<path d="M50 14V86M19 32L81 68M19 68L81 32" stroke="#0002" stroke-width="1.2"/>';
  } else if (arte.tipo === 'lata') {
    forma =
      `<rect x="34" y="20" width="32" height="62" rx="9" fill="${cor(0)}"/>` +
      `<rect x="34" y="32" width="32" height="26" fill="${cor(1)}"/>` +
      '<rect x="40" y="22" width="5" height="58" rx="2.5" fill="#fff5"/>';
  } else if (arte.tipo === 'burger') {
    forma =
      `<path d="M20 47c0-15 13-26 30-26s30 11 30 26Z" fill="${cor(0)}"/>` +
      [38, 50, 62].map((x) => `<circle cx="${x}" cy="34" r="1.8" fill="#fff9"/>`).join('') +
      `<path d="M18 50h64c0 7-5 12-12 12H30c-7 0-12-5-12-12Z" fill="${cor(1)}"/>` +
      '<path d="M24 63c4 3 9 4 14 4h24c5 0 10-1 14-4 0 7-5 11-11 11H35c-6 0-11-4-11-11Z" fill="#c98438"/>' +
      '<path d="M22 49h56" stroke="#0002" stroke-width="1.4"/>';
  } else if (arte.tipo === 'taco') {
    forma =
      `<path d="M18 30c0 27 14 45 32 45s32-18 32-45c0-4-3-7-7-7H25c-4 0-7 3-7 7Z" fill="${cor(0)}"/>` +
      `<path d="M27 34h46c-2 9-7 14-13 14H40c-6 0-11-5-13-14Z" fill="${cor(1)}"/>` +
      '<circle cx="40" cy="36" r="3" fill="#2f7d4f"/><circle cx="52" cy="33" r="2.4" fill="#d94a3a"/><circle cx="61" cy="38" r="2.6" fill="#f1c04f"/>' +
      '<path d="M18 30c0 27 14 45 32 45" stroke="#0003" stroke-width="2" fill="none"/>';
  } else if (arte.tipo === 'pao') {
    forma =
      `<path d="M20 62c0-19 13-32 30-32s30 13 30 32c0 9-7 15-16 15H36c-9 0-16-6-16-15Z" fill="${cor(0)}"/>` +
      '<path d="M38 38l-7 11M50 36l-7 13M62 38l-7 11" stroke="#0003" stroke-width="2.4" stroke-linecap="round"/>' +
      `<path d="M26 66h48" stroke="${cor(1)}" stroke-width="3" stroke-linecap="round"/>`;
  } else {
    forma =
      '<path d="M30 28H70L64 82H36Z" fill="#fff8"/>' +
      `<path d="M32 42H68L64 82H36Z" fill="${cor(0)}"/>` +
      `<path d="M54 14L58 28" stroke="${cor(1)}" stroke-width="3.5"/>`;
  }

  return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="100" height="100" fill="${arte.fundo || 'none'}"/>${forma}</svg>`;
}

/** HTML da imagem do item: foto quando existir, ilustração caso contrário. */
export function itemImage(item: { foto?: string; arte?: Arte }): string {
  if (item.foto) {
    return `<img src="${esc(item.foto)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover">`;
  }
  return artSvg(item.arte);
}
