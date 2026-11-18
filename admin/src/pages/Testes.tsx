import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import SeloStatus from '../components/SeloStatus';
import { listarClientes } from '../lib/db';
import { diasRestantes, prazoCurto } from '../lib/datas';
import { SITE_URL } from '../lib/site';
import type { Cliente } from '../lib/types';

type Filtro = 'todos' | 'em-teste' | 'expirados' | 'manutencao';

const FILTROS: Array<{ valor: Filtro; rotulo: string }> = [
  { valor: 'todos', rotulo: 'Todos' },
  { valor: 'em-teste', rotulo: 'Em teste' },
  { valor: 'expirados', rotulo: 'Expirados' },
  { valor: 'manutencao', rotulo: 'Em manutenção' },
];

function classePrazo(testeAte: string | null): string {
  if (!testeAte) return '';
  const dias = diasRestantes(testeAte);
  if (dias < 0) return 'vencido';
  if (dias <= 5) return 'urgente';
  return '';
}

export default function Testes() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');

  useEffect(() => {
    let ativo = true;

    listarClientes()
      .then((lista) => {
        if (ativo) setClientes(lista);
      })
      .catch((e: Error) => {
        if (ativo) setErro(e.message);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  const testers = useMemo(
    () =>
      clientes
        .filter((cliente) => cliente.status === 'teste')
        .sort((a, b) => (a.teste_ate ?? '').localeCompare(b.teste_ate ?? '')),
    [clientes],
  );

  const convertidos = useMemo(
    () => clientes.filter((cliente) => cliente.teste_ate && cliente.status === 'ativo'),
    [clientes],
  );

  const expirados = testers.filter(
    (cliente) => cliente.teste_ate && diasRestantes(cliente.teste_ate) < 0,
  );

  const taxa = convertidos.length + testers.length
    ? Math.round((convertidos.length / (convertidos.length + testers.length)) * 100)
    : 0;

  const lista = useMemo(() => {
    if (filtro === 'todos') return testers;
    if (filtro === 'em-teste')
      return testers.filter(
        (cliente) => !cliente.teste_ate || diasRestantes(cliente.teste_ate) >= 0,
      );
    if (filtro === 'expirados')
      return testers.filter(
        (cliente) => cliente.teste_ate && diasRestantes(cliente.teste_ate) < 0,
      );
    return testers.filter((cliente) => cliente.manutencao);
  }, [testers, filtro]);

  return (
    <>
      <div className="pagina-topo">
        <div>
          <h1>Testes</h1>
          <p>
            {testers.length} em teste · {expirados.length} expirado(s) · {convertidos.length}{' '}
            convertido(s)
          </p>
        </div>
      </div>

      {erro && <div className="aviso aviso-erro">{erro}</div>}

      <div className="cartao">
        <div className="resumo">
          <div className="resumo-item">
            <span className="resumo-rotulo">Taxa de conversão</span>
            <strong>{taxa}%</strong>
          </div>
          <div className="resumo-item">
            <span className="resumo-rotulo">Em teste</span>
            <strong>{testers.length - expirados.length}</strong>
          </div>
          <div className="resumo-item">
            <span className="resumo-rotulo">Expirados</span>
            <strong>{expirados.length}</strong>
          </div>
          <div className="resumo-item">
            <span className="resumo-rotulo">Viraram cliente</span>
            <strong>{convertidos.length}</strong>
          </div>
        </div>

        <div className="filtros">
          <div className="chips">
            {FILTROS.map(({ valor, rotulo }) => (
              <button
                key={valor}
                type="button"
                className={`chip ${filtro === valor ? 'chip-ativo' : ''}`}
                onClick={() => setFiltro(valor)}
              >
                {rotulo}
              </button>
            ))}
          </div>
        </div>

        {carregando ? (
          <p className="vazio">Carregando testes…</p>
        ) : lista.length === 0 ? (
          <p className="vazio">Nenhum teste neste filtro.</p>
        ) : (
          <table className="tabela">
            <thead>
              <tr>
                <th>Tester</th>
                <th>Pacote</th>
                <th>Termina em</th>
                <th>Prazo</th>
                <th>Status</th>
                <th aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {lista.map((cliente) => (
                <tr key={cliente.id}>
                  <td>
                    <span className="cliente-nome">{cliente.nome}</span>
                    <span className="cliente-slug">/{cliente.slug}</span>
                  </td>
                  <td data-rotulo="Pacote">
                    {cliente.pacote === 'completo' ? 'Completo' : 'Simples'}
                  </td>
                  <td data-rotulo="Termina em">
                    {cliente.teste_ate
                      ? new Date(`${cliente.teste_ate}T12:00:00`).toLocaleDateString('pt-BR')
                      : '—'}
                  </td>
                  <td data-rotulo="Prazo">
                    {cliente.teste_ate ? (
                      <span className={`teste-dias ${classePrazo(cliente.teste_ate)}`}>
                        {prazoCurto(cliente.teste_ate)}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td data-rotulo="Status">
                    <SeloStatus status={cliente.status} manutencao={cliente.manutencao} />
                  </td>
                  <td>
                    <div className="acoes-linha">
                      <a
                        className="btn btn-fantasma btn-pequeno"
                        href={`${SITE_URL}/${cliente.slug}`}
                        target="_blank"
                        rel="noopener"
                      >
                        Abrir ↗
                      </a>
                      <Link className="btn btn-contorno btn-pequeno" to={`/clientes/${cliente.id}`}>
                        Perfil
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
