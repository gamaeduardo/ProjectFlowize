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
  } else if (arte.tipo === 'bolo') {
    forma =
      `<path d="M24 44h52l-9 42H33Z" fill="${cor(0)}"/>` +
      `<path d="M24 44c6-11 46-11 52 0Z" fill="${cor(1)}"/>` +
      `<circle cx="50" cy="28" r="5" fill="${cor(1)}"/>` +
      '<path d="M30 58h40M33 70h34" stroke="#fff6" stroke-width="2.4"/>';
  } else if (arte.tipo === 'prato') {
    forma =
      '<circle cx="50" cy="50" r="34" fill="#f4efe7"/>' +
      `<circle cx="50" cy="50" r="26" fill="${cor(0)}"/>` +
      `<circle cx="42" cy="44" r="7" fill="${cor(1)}"/>` +
      `<circle cx="58" cy="53" r="8" fill="${cor(1)}"/>` +
      `<circle cx="47" cy="60" r="5" fill="${cor(0)}"/>` +
      '<path d="M36 38c7 6 14 5 21 0" stroke="#fff9" stroke-width="2" fill="none" stroke-linecap="round"/>';
  } else if (arte.tipo === 'sushi') {
    forma =
      '<circle cx="50" cy="50" r="29" fill="#2f2a26"/>' +
      `<circle cx="50" cy="50" r="22" fill="${cor(0)}"/>` +
      `<circle cx="50" cy="50" r="9" fill="${cor(1)}"/>` +
      '<circle cx="50" cy="50" r="3" fill="#fff5"/>' +
      '<path d="M29 36l42 28" stroke="#0002" stroke-width="1.4"/>';
  } else if (arte.tipo === 'marmita') {
    forma =
      `<rect x="20" y="34" width="60" height="46" rx="9" fill="${cor(0)}"/>` +
      '<rect x="20" y="30" width="60" height="9" rx="4.5" fill="#0003"/>' +
      '<rect x="25" y="40" width="24" height="34" rx="5" fill="#fff7"/>' +
      `<rect x="54" y="40" width="21" height="15" rx="4" fill="${cor(1)}"/>` +
      '<rect x="54" y="59" width="21" height="15" rx="4" fill="#7fb03a"/>' +
      '<path d="M31 48h12M31 56h12M31 64h8" stroke="#fff6" stroke-width="2.4" stroke-linecap="round"/>';
  } else if (arte.tipo === 'copo') {
    forma =
      `<path d="M33 26h34l-5 54c-.5 5-4.5 8-9.5 8H47.5c-5 0-9-3-9.5-8Z" fill="${cor(0)}"/>` +
      `<ellipse cx="50" cy="26" rx="17" ry="5" fill="${cor(1)}"/>` +
      '<path d="M64 10l-8 18" stroke="#fff8" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="44" cy="42" r="2.4" fill="#fff6"/><circle cx="56" cy="52" r="2" fill="#fff5"/><circle cx="48" cy="62" r="1.8" fill="#fff4"/>' +
      `<path d="M36 34h28" stroke="${cor(1)}" stroke-width="3" stroke-linecap="round" opacity=".5"/>`;
  } else if (arte.tipo === 'cafe') {
    forma =
      '<ellipse cx="50" cy="82" rx="30" ry="6" fill="#0002"/>' +
      `<path d="M26 38h42v20c0 13-9 22-21 22S26 71 26 58Z" fill="${cor(0)}"/>` +
      `<path d="M68 43h5a9 9 0 0 1 0 18h-5" stroke="${cor(0)}" stroke-width="4.5" fill="none"/>` +
      `<ellipse cx="47" cy="38" rx="21" ry="6" fill="${cor(1)}"/>` +
      '<path d="M40 28c-3-5 3-7 0-12M52 28c-3-5 3-7 0-12" stroke="#fff7" stroke-width="3" stroke-linecap="round"/>';
  } else if (arte.tipo === 'cerveja') {
    forma =
      `<path d="M33 32h30l-4 46c-.4 5-4 8-9 8h-4c-5 0-8.6-3-9-8Z" fill="${cor(0)}"/>` +
      `<path d="M33 32h30l-1 11H34Z" fill="${cor(1)}"/>` +
      '<path d="M31 24c0-4 4-7 9-7 2-4 7-4 10-2 3-3 9-2 10 2 5 0 8 3 8 7Z" fill="#fffaf0"/>' +
      '<path d="M40 52h16M41 60h14" stroke="#fff5" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="46" cy="44" r="1.6" fill="#fff6"/><circle cx="55" cy="40" r="1.3" fill="#fff5"/>';
  } else if (arte.tipo === 'salada') {
    forma =
      `<path d="M18 48h64c0 23-14 36-32 36S18 71 18 48Z" fill="${cor(0)}"/>` +
      `<ellipse cx="50" cy="48" rx="32" ry="8" fill="${cor(1)}"/>` +
      '<path d="M30 42c2-12 10-18 18-18-1 10-8 16-18 18Z" fill="#4f8f3a"/>' +
      '<path d="M70 42c-2-12-10-18-18-18 1 10 8 16 18 18Z" fill="#7fb03a"/>' +
      '<path d="M44 40c1-10 7-16 14-16 0 9-6 14-14 16Z" fill="#a9d46b"/>' +
      '<circle cx="38" cy="47" r="4" fill="#c0392b"/><circle cx="58" cy="46" r="3.4" fill="#e0a02a"/><circle cx="49" cy="44" r="2.6" fill="#c0392b"/>';
  } else if (arte.tipo === 'porcao') {
    forma =
      '<ellipse cx="50" cy="66" rx="32" ry="12" fill="#f4efe7"/>' +
      '<ellipse cx="50" cy="63" rx="24" ry="8" fill="#e6ddcf"/>' +
      `<path d="M30 58c0-14 9-24 20-24s20 10 20 24Z" fill="${cor(0)}"/>` +
      `<path d="M36 54c4 6 24 6 28 0" stroke="${cor(1)}" stroke-width="3" stroke-linecap="round" fill="none"/>` +
      '<circle cx="43" cy="42" r="3" fill="#f1c04f"/><circle cx="57" cy="40" r="2.6" fill="#c0392b"/><circle cx="50" cy="47" r="2.4" fill="#7fb03a"/>';
  } else if (arte.tipo === 'acai') {
    forma =
      `<path d="M32 34h36l-5 44c-1 5-5 8-10 8H47c-5 0-9-3-10-8Z" fill="${cor(0)}"/>` +
      `<ellipse cx="50" cy="34" rx="18" ry="6" fill="${cor(1)}"/>` +
      '<circle cx="43" cy="32" r="3" fill="#f1c04f"/><circle cx="55" cy="31" r="2.6" fill="#7fb03a"/><circle cx="49" cy="29" r="2.4" fill="#c0392b"/>' +
      '<path d="M62 18l-7 18" stroke="#fff8" stroke-width="3.5" stroke-linecap="round"/>';
  } else if (arte.tipo === 'sorvete') {
    forma =
      '<ellipse cx="50" cy="88" rx="22" ry="4" fill="#0001"/>' +
      '<path d="M37 48h26l-9 34c-1.4 5-6.6 5-8 0Z" fill="#d99a55"/>' +
      '<path d="M41 56l10 7M44 66l8 5M47 76l4 2" stroke="#8a4b2a" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>' +
      `<circle cx="43" cy="42" r="14" fill="${cor(0)}"/>` +
      `<circle cx="58" cy="37" r="12" fill="${cor(1)}"/>` +
      '<circle cx="63" cy="21" r="4" fill="#c0392b"/>' +
      '<path d="M63 17c0-4 2-6 6-6" stroke="#2f7d4f" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<g fill="#fff8ef" opacity=".9">' +
      '<rect x="33" y="39" width="6" height="2" rx="1" transform="rotate(-20 36 40)"/>' +
      '<rect x="53" y="45" width="6" height="2" rx="1" transform="rotate(16 56 46)"/>' +
      '<rect x="46" y="28" width="6" height="2" rx="1" transform="rotate(-12 49 29)"/>' +
      '</g>';
  } else if (arte.tipo === 'pastel') {
    forma =
      '<ellipse cx="50" cy="82" rx="30" ry="6" fill="#0001"/>' +
      '<rect x="12" y="66" width="76" height="16" rx="3" fill="#fff8e7"/>' +
      '<g fill="#d9482f" opacity=".18"><rect x="12" y="66" width="76" height="3"/><rect x="12" y="79" width="76" height="3"/></g>' +
      `<path d="M15 60c0-16 15-27 35-27s35 11 35 27c0 6-5 10-12 10H27c-7 0-12-4-12-10Z" fill="${cor(0)}"/>` +
      `<path d="M15 60c0-16 15-27 35-27s35 11 35 27" fill="none" stroke="${cor(1)}" stroke-width="2.6" stroke-dasharray="1 5" stroke-linecap="round"/>` +
      '<path d="M22 57c9 4 17 4 28 0 9 4 17 4 28 0" stroke="#8a4b2a" stroke-width="2.2" stroke-linecap="round" opacity=".45"/>' +
      '<path d="M34 22c-3-4 3-6 0-10M50 18c-3-4 3-6 0-10M66 22c-3-4 3-6 0-10" stroke="#000" stroke-opacity=".12" stroke-width="2.4" stroke-linecap="round"/>';
  } else if (arte.tipo === 'hotdog') {
    forma =
      '<ellipse cx="50" cy="84" rx="34" ry="6" fill="#0001"/>' +
      '<path d="M16 56c0-9 8-15 18-15h32c10 0 18 6 18 15s-8 15-18 15H34c-10 0-18-6-18-15Z" fill="#e3b172"/>' +
      '<path d="M22 54c0-6 5-9 12-9h32c7 0 12 3 12 9" fill="#f2cd9a"/>' +
      `<rect x="18" y="42" width="64" height="18" rx="9" fill="${cor(0)}"/>` +
      '<path d="M24 51c6-4 12-4 18 0s12 4 18 0 12-4 16 0" stroke="#f1c04f" stroke-width="3.5" stroke-linecap="round" fill="none"/>' +
      '<path d="M30 47c4-3 8-3 12 0M60 47c4-3 8-3 12 0" stroke="#0003" stroke-width="2" stroke-linecap="round"/>';
  } else if (arte.tipo === 'espeto') {
    forma =
      '<ellipse cx="50" cy="86" rx="28" ry="5" fill="#0001"/>' +
      '<path d="M22 78 78 20" stroke="#cfcfd4" stroke-width="4" stroke-linecap="round"/>' +
      '<g transform="rotate(-45 50 50)">' +
      `<rect x="38" y="28" width="24" height="17" rx="5" fill="${cor(0)}"/>` +
      `<rect x="38" y="47" width="24" height="17" rx="5" fill="${cor(1)}"/>` +
      `<rect x="38" y="66" width="24" height="17" rx="5" fill="${cor(0)}"/>` +
      '<path d="M44 33h12M44 38h12M44 52h12M44 57h12M44 71h12M44 76h12" stroke="#0003" stroke-width="1.6" stroke-linecap="round"/>' +
      '</g>';
  } else if (arte.tipo === 'peixe') {
    forma =
      '<ellipse cx="50" cy="80" rx="36" ry="8" fill="#f4efe7"/>' +
      `<path d="M14 52c9-13 24-21 41-21 13 0 24 4 32 11-4 11-15 19-30 21-17 2-33-2-43-11Z" fill="${cor(0)}"/>` +
      `<path d="M87 42l11-9v38l-11-9Z" fill="${cor(0)}"/>` +
      `<path d="M42 32c4-8 14-11 21-7-2 9-11 13-21 7Z" fill="${cor(1)}"/>` +
      '<circle cx="30" cy="49" r="3.4" fill="#122a2d"/><circle cx="31" cy="48" r="1.1" fill="#fff"/>' +
      '<path d="M34 54c2 7 8 12 15 14M46 58c4 2 9 2 13 0" stroke="#fff6" stroke-width="2.2" stroke-linecap="round" fill="none"/>' +
      '<circle cx="26" cy="70" r="6.4" fill="#f1d06a"/><circle cx="26" cy="70" r="3.2" fill="#f8e6a0"/>' +
      '<path d="M26 60v20M16 70h20" stroke="#e8c06a" stroke-width="1.4"/>';
  } else if (arte.tipo === 'esfiha') {
    forma =
      '<ellipse cx="50" cy="82" rx="34" ry="7" fill="#f4efe7"/>' +
      `<circle cx="50" cy="51" r="33" fill="${cor(1)}"/>` +
      '<circle cx="50" cy="51" r="33" fill="none" stroke="#0001"/>' +
      '<circle cx="50" cy="51" r="29" fill="none" stroke="#d9a35a" stroke-width="3" stroke-dasharray="1 4"/>' +
      `<circle cx="50" cy="51" r="23" fill="${cor(0)}"/>` +
      '<g fill="#00000022">' +
      '<circle cx="42" cy="42" r="4.4"/><circle cx="58" cy="40" r="3.6"/><circle cx="62" cy="54" r="4.2"/>' +
      '<circle cx="45" cy="58" r="3.8"/><circle cx="54" cy="49" r="3.2"/><circle cx="38" cy="52" r="3"/>' +
      '</g>' +
      '<g fill="#4f8f3a"><circle cx="46" cy="46" r="2"/><circle cx="57" cy="55" r="1.8"/><circle cx="40" cy="58" r="1.6"/></g>';
  } else if (arte.tipo === 'crepe') {
    forma =
      '<ellipse cx="50" cy="84" rx="32" ry="6" fill="#0001"/>' +
      `<path d="M17 70c6-31 20-48 33-48s27 17 33 48c0 6-6 10-14 10H31c-8 0-14-4-14-10Z" fill="${cor(0)}"/>` +
      `<path d="M29 66c3-9 11-15 21-15s18 6 21 15Z" fill="${cor(1)}"/>` +
      '<path d="M31 66c4 4 10 6 19 6s15-2 19-6" stroke="#c98e45" stroke-width="3" stroke-linecap="round" fill="none"/>' +
      '<path d="M37 58c4 2 9 3 13 3s9-1 13-3" stroke="#fff6" stroke-width="2" stroke-linecap="round" fill="none"/>';
  } else if (arte.tipo === 'churros') {
    forma =
      '<ellipse cx="50" cy="84" rx="32" ry="5" fill="#0001"/>' +
      '<g transform="rotate(-20 50 50)">' +
      '<rect x="12" y="31" width="76" height="15" rx="7.5" fill="#b5732e"/>' +
      '<rect x="12" y="34" width="76" height="4" rx="2" fill="#d99a55" opacity=".85"/>' +
      `<rect x="12" y="50" width="76" height="15" rx="7.5" fill="${cor(0)}"/>` +
      '<rect x="12" y="53" width="76" height="4" rx="2" fill="#e8b877" opacity=".7"/>' +
      '<path d="M22 31v15M31 31v15M40 31v15M49 31v15M58 31v15M67 31v15M76 31v15M22 50v15M31 50v15M40 50v15M49 50v15M58 50v15M67 50v15M76 50v15" stroke="#a86a2a" stroke-width="2.4" opacity=".6"/>' +
      '</g>' +
      '<g fill="#fff8ef"><circle cx="24" cy="66" r="1.7"/><circle cx="40" cy="70" r="1.4"/><circle cx="58" cy="72" r="1.6"/><circle cx="72" cy="66" r="1.3"/><circle cx="34" cy="24" r="1.4"/><circle cx="60" cy="22" r="1.5"/><circle cx="78" cy="30" r="1.2"/></g>';
  } else if (arte.tipo === 'milkshake') {
    forma =
      '<ellipse cx="50" cy="88" rx="23" ry="4" fill="#0001"/>' +
      `<path d="M32 28h36l-5 53c-.4 5-4 8-9 8H46c-5 0-8.6-3-9-8Z" fill="${cor(0)}"/>` +
      `<rect x="30" y="24" width="40" height="8" rx="4" fill="${cor(1)}"/>` +
      '<circle cx="41" cy="20" r="8" fill="#fffaf6"/><circle cx="50" cy="15" r="9" fill="#fffaf6"/><circle cx="59" cy="20" r="7" fill="#fffaf6"/>' +
      '<circle cx="50" cy="8" r="3.4" fill="#c0392b"/><path d="M50 5c0-3 2-4 5-4" stroke="#2f7d4f" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M63 12 55 30" stroke="#c94a85" stroke-width="4" stroke-linecap="round"/>' +
      '<g fill="#fff" opacity=".45"><circle cx="43" cy="46" r="2.4"/><circle cx="56" cy="56" r="2"/><circle cx="47" cy="66" r="1.8"/></g>';
  } else if (arte.tipo === 'vinho') {
    forma =
      '<ellipse cx="50" cy="86" rx="22" ry="4" fill="#0001"/>' +
      '<path d="M30 15h40l-2 23c-1 12-8 20-18 20s-17-8-18-20Z" fill="#eef4f7" opacity=".5"/>' +
      `<path d="M32 33h36l-1.6 8c-1 10-7.6 16-16.4 16S34.6 51 33.6 41Z" fill="${cor(0)}"/>` +
      `<ellipse cx="50" cy="33" rx="18" ry="4" fill="${cor(1)}" opacity=".65"/>` +
      '<path d="M50 58v18" stroke="#cfd6dc" stroke-width="3"/>' +
      '<ellipse cx="50" cy="80" rx="13" ry="3.2" fill="#cfd6dc"/>' +
      '<ellipse cx="50" cy="15" rx="20" ry="5" fill="none" stroke="#cfd6dc" stroke-width="2.4"/>';
  } else if (arte.tipo === 'barra') {
    forma =
      '<ellipse cx="50" cy="86" rx="30" ry="5" fill="#0001"/>' +
      '<g transform="rotate(-8 50 50)">' +
      `<rect x="21" y="26" width="58" height="48" rx="5" fill="${cor(0)}"/>` +
      `<rect x="25" y="30" width="50" height="40" rx="3" fill="${cor(1)}" opacity=".28"/>` +
      '<path d="M21 42h58M21 58h58M40 26v48M60 26v48" stroke="#0004" stroke-width="3"/>' +
      '<rect x="23" y="28" width="5" height="44" rx="2.5" fill="#fff5" opacity=".6"/>' +
      '</g>' +
      '<circle cx="76" cy="24" r="4" fill="#c98438"/><circle cx="24" cy="74" r="3.2" fill="#8a4b2a"/>';
  } else if (arte.tipo === 'panqueca') {
    forma =
      '<ellipse cx="50" cy="84" rx="34" ry="6" fill="#0001"/>' +
      '<ellipse cx="50" cy="72" rx="32" ry="10" fill="#e8b877"/>' +
      '<ellipse cx="50" cy="62" rx="30" ry="9" fill="#d9a35a"/>' +
      '<ellipse cx="50" cy="52" rx="28" ry="8" fill="#e8b877"/>' +
      `<path d="M22 60c0 6 13 11 28 11s28-5 28-11" stroke="${cor(1)}" stroke-width="5" stroke-linecap="round" fill="none" opacity=".8"/>` +
      `<circle cx="30" cy="66" r="3" fill="${cor(1)}" opacity=".8"/><circle cx="68" cy="64" r="2.6" fill="${cor(1)}" opacity=".8"/>` +
      '<rect x="42" y="37" width="16" height="9" rx="2.5" fill="#f4e3a1" transform="rotate(-8 50 41)"/>' +
      '<circle cx="36" cy="52" r="3.4" fill="#c0392b"/><circle cx="62" cy="54" r="3" fill="#7a2f4a"/>';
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
