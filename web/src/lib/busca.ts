/** Normaliza texto para busca: sem acentos, caixa baixa e espaços simples. */
export function normalizarBusca(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Texto pesquisável de um item, já normalizado para o atributo data-*. */
export function textoBusca(
  item: {
    nome: string;
    desc?: string;
    ingredientes?: string[];
    etiqueta?: string;
  },
  categoria: string,
): string {
  return normalizarBusca(
    [
      item.nome,
      item.desc,
      item.ingredientes?.join(' '),
      item.etiqueta,
      categoria,
    ]
      .filter(Boolean)
      .join(' '),
  );
}
