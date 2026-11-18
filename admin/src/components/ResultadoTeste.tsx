import { useMemo, useState } from 'react';
import { hojeISO, prazoCurto, somarDias } from '../lib/datas';
import type { Visita } from '../lib/types';

interface Props {
  nome: string;
  testeAte: string | null;
  visitas: Visita[];
}

function dataCurta(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR');
}

/**
 * Resumo do teste: o que o prospect viu e quantos pedidos começou.
 *
 * Os números vêm do contador próprio (`pageviews`), porque o Umami Hobby não
 * tem API. O texto de "Copiar resumo" é o que você envia no WhatsApp na hora
 * de fechar a negociação.
 */
export default function ResultadoTeste({ nome, testeAte, visitas }: Props) {
  const [copiado, setCopiado] = useState(false);

  const totais = useMemo(() => {
    const acessos = visitas.reduce((soma, v) => soma + v.visitas, 0);
    const iniciados = visitas.reduce((soma, v) => soma + v.pedidos_iniciados, 0);
    const enviados = visitas.reduce((soma, v) => soma + v.pedidos_enviados, 0);
    const conversao = acessos ? Math.round((enviados / acessos) * 1000) / 10 : 0;
    const ultima = visitas.length
      ? visitas.reduce((maior, v) => (v.dia > maior ? v.dia : maior), visitas[0].dia)
      : null;
    return { acessos, iniciados, enviados, conversao, ultima };
  }, [visitas]);

  const serie = useMemo(() => {
    const mapa = new Map(visitas.map((v) => [v.dia, v.visitas]));
    const hoje = hojeISO();
    return Array.from({ length: 15 }, (_, indice) => {
      const dia = somarDias(hoje, indice - 14);
      return { dia, visitas: mapa.get(dia) ?? 0 };
    });
  }, [visitas]);

  const maior = Math.max(1, ...serie.map((ponto) => ponto.visitas));

  const resumo = [
    `Resumo do teste — ${nome}`,
    testeAte ? `Período até ${dataCurta(testeAte)}` : '',
    '',
    `${totais.acessos} acessos ao cardápio`,
    `${totais.iniciados} pedidos iniciados`,
    `${totais.enviados} pedidos enviados`,
    `Conversão: ${totais.conversao}%`,
    totais.ultima ? `Último acesso: ${dataCurta(totais.ultima)}` : 'Sem acesso registrado',
    '',
    'Quer manter o cardápio no ar? Eu ativo o Completo e você ganha a tela de abertura,',
    'banners, busca e o layout de computador.',
  ]
    .filter((linha) => linha !== '')
    .join('\n');

  async function copiar() {
    try {
      await navigator.clipboard.writeText(resumo);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <div className="teste-resultado">
      <div className="teste-topo">
        <div>
          <h2>Resultado do teste</h2>
          <p className="cliente-slug">
            {testeAte ? `Termina em ${dataCurta(testeAte)} · ${prazoCurto(testeAte)}` : 'Sem prazo definido'}
          </p>
        </div>
        <button className="btn btn-contorno btn-pequeno" type="button" onClick={copiar}>
          {copiado ? 'Copiado ✓' : 'Copiar resumo'}
        </button>
      </div>

      <div className="resumo">
        <div className="resumo-item">
          <span className="resumo-rotulo">Acessos</span>
          <strong>{totais.acessos}</strong>
        </div>
        <div className="resumo-item">
          <span className="resumo-rotulo">Pedidos iniciados</span>
          <strong>{totais.iniciados}</strong>
        </div>
        <div className="resumo-item">
          <span className="resumo-rotulo">Pedidos enviados</span>
          <strong>{totais.enviados}</strong>
        </div>
        <div className="resumo-item">
          <span className="resumo-rotulo">Conversão</span>
          <strong>{totais.conversao}%</strong>
        </div>
      </div>

      <div className="mini-grafico" aria-label="Acessos nos últimos 15 dias">
        {serie.map((ponto) => (
          <span
            key={ponto.dia}
            className="mini-barra"
            style={{ height: `${Math.max(4, (ponto.visitas / maior) * 100)}%` }}
            title={`${dataCurta(ponto.dia)}: ${ponto.visitas} acesso(s)`}
          />
        ))}
      </div>

      <p className="cliente-slug">
        Último acesso:{' '}
        {totais.ultima ? dataCurta(totais.ultima) : 'nenhum acesso registrado'}
      </p>
    </div>
  );
}
