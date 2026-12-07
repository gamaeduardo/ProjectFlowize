import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import sementes from '../data/scripts-prospeccao.json';
import { excluirScript, importarScripts, listarScripts, salvarScript } from '../lib/db';
import {
  SITUACOES_SCRIPT,
  descricaoSituacao,
  normalizarTexto,
  ordemSituacao,
  parsearImportacao,
  rotuloSituacao,
  slugificar,
  type RespostaScript,
  type ScriptEntrada,
  type ScriptProspeccao,
  type SituacaoScript,
} from '../lib/scripts';

const BIBLIOTECA_INICIAL = sementes as ScriptEntrada[];

type Filtro = 'todos' | SituacaoScript;

function contarPorSituacao(scripts: ScriptProspeccao[]): Record<string, number> {
  const contagem: Record<string, number> = {};
  for (const script of scripts) {
    contagem[script.situacao] = (contagem[script.situacao] ?? 0) + 1;
  }
  return contagem;
}

function textoDoScript(script: ScriptProspeccao): string {
  return normalizarTexto(
    [
      script.titulo,
      script.objetivo,
      script.mensagem,
      script.tags.join(' '),
      script.quando_usar.join(' '),
      script.respostas.map((resposta) => `${resposta.pergunta} ${resposta.resposta}`).join(' '),
      script.dicas.join(' '),
    ].join(' '),
  );
}

function limparParaExportar(script: ScriptProspeccao): ScriptEntrada {
  return {
    slug: script.slug,
    situacao: script.situacao,
    titulo: script.titulo,
    objetivo: script.objetivo,
    quando_usar: script.quando_usar,
    mensagem: script.mensagem,
    respostas: script.respostas,
    relacionadas: script.relacionadas,
    dicas: script.dicas,
    tags: script.tags,
    ordem: script.ordem,
  };
}

function baixarJson(nome: string, dados: unknown) {
  const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function Scripts() {
  const [scripts, setScripts] = useState<ScriptProspeccao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [abertos, setAbertos] = useState<Set<string>>(new Set());
  const [criando, setCriando] = useState(false);
  const [editando, setEditando] = useState<ScriptProspeccao | null>(null);
  const [importando, setImportando] = useState(false);

  async function carregar() {
    setErro('');
    try {
      setScripts(await listarScripts());
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    void carregar();
  }, []);

  useEffect(() => {
    if (!aviso) return;
    const timer = window.setTimeout(() => setAviso(''), 5000);
    return () => window.clearTimeout(timer);
  }, [aviso]);

  const resumo = useMemo(() => {
    return {
      total: scripts.length,
      situacoes: new Set(scripts.map((script) => script.situacao)).size,
      respostas: scripts.reduce((total, script) => total + script.respostas.length, 0),
      dicas: scripts.reduce((total, script) => total + script.dicas.length, 0),
    };
  }, [scripts]);

  const contagem = useMemo(() => contarPorSituacao(scripts), [scripts]);

  const grupos = useMemo(() => {
    const termo = normalizarTexto(busca);

    return SITUACOES_SCRIPT.map((situacao) => ({
      ...situacao,
      scripts: scripts
        .filter((script) => {
          if (filtro !== 'todos' && script.situacao !== filtro) return false;
          if (!termo) return true;
          return textoDoScript(script).includes(termo);
        })
        .filter((script) => script.situacao === situacao.valor)
        .sort(
          (a, b) =>
            a.ordem - b.ordem ||
            a.titulo.localeCompare(b.titulo, 'pt-BR', { sensitivity: 'base' }),
        ),
    })).filter((grupo) => grupo.scripts.length > 0);
  }, [scripts, busca, filtro]);

  async function copiar(texto: string, rotulo: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setAviso(`${rotulo} copiado.`);
    } catch {
      const area = document.createElement('textarea');
      area.value = texto;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
      setAviso(`${rotulo} copiado.`);
    }
  }

  function alternarScript(slug: string) {
    setAbertos((atual) => {
      const proximo = new Set(atual);
      if (proximo.has(slug)) proximo.delete(slug);
      else proximo.add(slug);
      return proximo;
    });
  }

  function abrirRelacionado(script: ScriptProspeccao) {
    setBusca('');
    setFiltro('todos');
    setAbertos((atual) => new Set(atual).add(script.slug));
    window.setTimeout(() => {
      document.getElementById(`script-${script.slug}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 60);
  }

  async function remover(script: ScriptProspeccao) {
    if (!confirm(`Excluir o script "${script.titulo}"?`)) return;
    setErro('');
    setAviso('');
    try {
      await excluirScript(script.id);
      setScripts((atual) => atual.filter((item) => item.id !== script.id));
      setAviso('Script excluído.');
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  async function carregarInicial() {
    if (
      !confirm(
        `Adicionar ${BIBLIOTECA_INICIAL.length} scripts de exemplo à biblioteca? ` +
          'Os scripts com o mesmo slug serão ignorados.',
      )
    ) {
      return;
    }
    setErro('');
    setAviso('');
    try {
      const resultado = await importarScripts(BIBLIOTECA_INICIAL, 'adicionar');
      setAviso(mensagemImportacao(resultado.adicionados, resultado.ignorados));
      await carregar();
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  function exportar() {
    const data = new Date().toISOString().slice(0, 10);
    baixarJson(
      `flowize-scripts-${data}.json`,
      scripts.map(limparParaExportar),
    );
    setAviso('Biblioteca exportada em JSON.');
  }

  return (
    <>
      <div className="pagina-topo">
        <div className="pagina-topo-texto">
          <h1>Scripts de prospecção</h1>
          <p>
            Abordagens, respostas e dicas organizadas por etapa da negociação. Copy pronta para
            usar no WhatsApp, no direct ou no balcão.
          </p>
        </div>
        <div className="acoes">
          <button
            className="btn btn-contorno"
            type="button"
            onClick={exportar}
            disabled={scripts.length === 0}
          >
            Exportar JSON
          </button>
          <button className="btn btn-contorno" type="button" onClick={() => setImportando(true)}>
            Importar JSON
          </button>
          <button className="btn btn-primario" type="button" onClick={() => setCriando(true)}>
            Novo script
          </button>
        </div>
      </div>

      {erro && <div className="aviso aviso-erro">{erro}</div>}
      {aviso && <div className="aviso aviso-ok">{aviso}</div>}

      <div className="resumo">
        <div className="resumo-item">
          <span className="resumo-rotulo">Scripts</span>
          <strong>{resumo.total}</strong>
          <small>na biblioteca</small>
        </div>
        <div className="resumo-item">
          <span className="resumo-rotulo">Situações cobertas</span>
          <strong>
            {resumo.situacoes}/{SITUACOES_SCRIPT.length}
          </strong>
          <small>etapas da negociação</small>
        </div>
        <div className="resumo-item">
          <span className="resumo-rotulo">Respostas prontas</span>
          <strong>{resumo.respostas}</strong>
          <small>para objeções e dúvidas</small>
        </div>
        <div className="resumo-item">
          <span className="resumo-rotulo">Dicas</span>
          <strong>{resumo.dicas}</strong>
          <small>para conduzir melhor</small>
        </div>
      </div>

      {carregando ? (
        <div className="cartao">
          <p className="vazio">Carregando scripts…</p>
        </div>
      ) : scripts.length === 0 ? (
        <div className="cartao script-vazio">
          <h2>A biblioteca está vazia</h2>
          <p>
            Cadastre um script manualmente ou carregue a biblioteca inicial com as principais
            situações da prospecção. Tudo pode ser editado depois.
          </p>
          <div className="acoes">
            <button className="btn btn-primario" type="button" onClick={() => void carregarInicial()}>
              Carregar biblioteca inicial
            </button>
            <button className="btn btn-contorno" type="button" onClick={() => setCriando(true)}>
              Criar do zero
            </button>
          </div>
        </div>
      ) : (
        <div className="cartao">
          <div className="filtros">
            <div className="campo campo-busca">
              <input
                type="search"
                placeholder="Buscar por título, mensagem, resposta ou tag…"
                value={busca}
                onChange={(evento) => setBusca(evento.target.value)}
                aria-label="Buscar scripts"
              />
            </div>
            <div className="chips">
              <button
                type="button"
                className={`chip ${filtro === 'todos' ? 'chip-ativo' : ''}`}
                onClick={() => setFiltro('todos')}
              >
                Todas ({scripts.length})
              </button>
              {SITUACOES_SCRIPT.map((situacao) => (
                <button
                  key={situacao.valor}
                  type="button"
                  className={`chip ${filtro === situacao.valor ? 'chip-ativo' : ''}`}
                  onClick={() => setFiltro(situacao.valor)}
                >
                  {situacao.rotulo} ({contagem[situacao.valor] ?? 0})
                </button>
              ))}
            </div>
          </div>

          {grupos.length === 0 ? (
            <p className="vazio">Nenhum script encontrado com essa busca ou filtro.</p>
          ) : (
            grupos.map((grupo) => (
              <section className="scripts-grupo" key={grupo.valor}>
                <div className="scripts-grupo-topo">
                  <div>
                    <h2>{grupo.rotulo}</h2>
                    <p>{grupo.descricao}</p>
                  </div>
                  <span className="selo selo-neutro">
                    {grupo.scripts.length} {grupo.scripts.length === 1 ? 'script' : 'scripts'}
                  </span>
                </div>

                <div className="scripts-grade">
                  {grupo.scripts.map((script) => (
                    <article
                      className={`script-card ${abertos.has(script.slug) ? 'script-card-aberto' : ''}`}
                      id={`script-${script.slug}`}
                      key={script.id}
                    >
                      <button
                        className="script-cabecalho"
                        type="button"
                        aria-expanded={abertos.has(script.slug)}
                        onClick={() => alternarScript(script.slug)}
                      >
                        <span className="script-cabecalho-texto">
                          <span className="script-meta">
                            <span className="script-situacao">{rotuloSituacao(script.situacao)}</span>
                            {script.tags.map((tag) => (
                              <span className="script-tag" key={tag}>
                                {tag}
                              </span>
                            ))}
                          </span>
                          <strong>{script.titulo}</strong>
                          {script.objetivo && <span className="script-objetivo">{script.objetivo}</span>}
                        </span>
                        <span className="script-cabecalho-lado">
                          {script.respostas.length > 0 && (
                            <span className="script-contagem">
                              {script.respostas.length}{' '}
                              {script.respostas.length === 1 ? 'resposta' : 'respostas'}
                            </span>
                          )}
                          <span
                            className={`script-seta ${abertos.has(script.slug) ? 'script-seta-aberta' : ''}`}
                            aria-hidden="true"
                          >
                            ⌄
                          </span>
                        </span>
                      </button>

                      {abertos.has(script.slug) && (
                        <div className="script-corpo">
                          <div className="script-acoes">
                            <button
                              className="btn btn-contorno btn-pequeno"
                              type="button"
                              onClick={() => void copiar(script.mensagem, 'Script')}
                            >
                              Copiar script
                            </button>
                            <button
                              className="btn btn-fantasma btn-pequeno"
                              type="button"
                              onClick={() => setEditando(script)}
                            >
                              Editar
                            </button>
                            <button
                              className="btn btn-fantasma btn-pequeno"
                              type="button"
                              onClick={() => void remover(script)}
                            >
                              Excluir
                            </button>
                          </div>

                          {script.quando_usar.length > 0 && (
                            <section className="script-secao">
                              <h4>Quando usar</h4>
                              <ul className="script-lista">
                                {script.quando_usar.map((item) => (
                                  <li key={item}>{item}</li>
                                ))}
                              </ul>
                            </section>
                          )}

                          <section className="script-secao">
                            <h4>Script principal</h4>
                            <p className="script-mensagem">{script.mensagem}</p>
                          </section>

                          {script.respostas.length > 0 && (
                            <section className="script-secao">
                              <h4>Respostas principais</h4>
                              <div className="script-respostas">
                                {script.respostas.map((resposta, indice) => (
                                  <div
                                    className="script-resposta"
                                    key={`${script.id}-resposta-${indice}`}
                                  >
                                    <div className="script-resposta-topo">
                                      <b>{resposta.pergunta}</b>
                                      <button
                                        className="btn btn-fantasma btn-pequeno"
                                        type="button"
                                        onClick={() =>
                                          void copiar(resposta.resposta, 'Resposta')
                                        }
                                      >
                                        Copiar
                                      </button>
                                    </div>
                                    <p>{resposta.resposta}</p>
                                  </div>
                                ))}
                              </div>
                            </section>
                          )}

                          {script.relacionadas.length > 0 && (
                            <section className="script-secao">
                              <h4>Scripts relacionados</h4>
                              <div className="script-relacionadas">
                                {script.relacionadas.map((slug) => {
                                  const alvo = scripts.find((item) => item.slug === slug);
                                  return (
                                    <button
                                      className="chip"
                                      type="button"
                                      key={slug}
                                      disabled={!alvo}
                                      onClick={() => alvo && abrirRelacionado(alvo)}
                                      title={alvo ? `Abrir ${alvo.titulo}` : 'Script não encontrado'}
                                    >
                                      {alvo?.titulo ?? slug}
                                    </button>
                                  );
                                })}
                              </div>
                            </section>
                          )}

                          {script.dicas.length > 0 && (
                            <section className="script-secao">
                              <h4>Dicas</h4>
                              <ul className="script-lista script-dicas">
                                {script.dicas.map((dica) => (
                                  <li key={dica}>{dica}</li>
                                ))}
                              </ul>
                            </section>
                          )}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      )}

      {(criando || editando) && (
        <FormularioScript
          script={editando}
          scripts={scripts}
          onFechar={() => {
            setCriando(false);
            setEditando(null);
          }}
          onSalvo={async (mensagem) => {
            setCriando(false);
            setEditando(null);
            setAviso(mensagem);
            await carregar();
          }}
        />
      )}

      {importando && (
        <ImportarScripts
          scripts={scripts}
          onFechar={() => setImportando(false)}
          onSalvo={async (mensagem) => {
            setImportando(false);
            setAviso(mensagem);
            await carregar();
          }}
        />
      )}
    </>
  );
}

function mensagemImportacao(adicionados: number, ignorados: number): string {
  const partes = [plural(adicionados, 'script adicionado', 'scripts adicionados')];
  if (ignorados > 0) partes.push(plural(ignorados, 'ignorado', 'ignorados') + ' por slug repetido');
  return `${partes.join(' · ')}.`;
}

function plural(quantidade: number, singular: string, pluralTexto: string): string {
  return `${quantidade} ${quantidade === 1 ? singular : pluralTexto}`;
}

function FormularioScript({
  script,
  scripts,
  onFechar,
  onSalvo,
}: {
  script: ScriptProspeccao | null;
  scripts: ScriptProspeccao[];
  onFechar: () => void;
  onSalvo: (mensagem: string) => Promise<void>;
}) {
  const [titulo, setTitulo] = useState(script?.titulo ?? '');
  const [situacao, setSituacao] = useState<SituacaoScript>(
    script?.situacao ?? SITUACOES_SCRIPT[0].valor,
  );
  const [objetivo, setObjetivo] = useState(script?.objetivo ?? '');
  const [quandoUsar, setQuandoUsar] = useState((script?.quando_usar ?? []).join('\n'));
  const [mensagem, setMensagem] = useState(script?.mensagem ?? '');
  const [respostas, setRespostas] = useState<RespostaScript[]>(
    script?.respostas?.length ? script.respostas : [{ pergunta: '', resposta: '' }],
  );
  const [dicas, setDicas] = useState((script?.dicas ?? []).join('\n'));
  const [tags, setTags] = useState((script?.tags ?? []).join(', '));
  const [relacionadas, setRelacionadas] = useState<string[]>(script?.relacionadas ?? []);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  const outros = useMemo(
    () =>
      scripts
        .filter((item) => item.id !== script?.id)
        .slice()
        .sort(
          (a, b) =>
            ordemSituacao(a.situacao) - ordemSituacao(b.situacao) ||
            a.titulo.localeCompare(b.titulo, 'pt-BR', { sensitivity: 'base' }),
        ),
    [scripts, script],
  );

  function atualizarResposta(indice: number, mudanca: Partial<RespostaScript>) {
    setRespostas((atual) =>
      atual.map((resposta, posicao) =>
        posicao === indice ? { ...resposta, ...mudanca } : resposta,
      ),
    );
  }

  function alternarRelacionada(slug: string) {
    setRelacionadas((atual) =>
      atual.includes(slug) ? atual.filter((item) => item !== slug) : [...atual, slug],
    );
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();

    if (titulo.trim().length < 3) {
      setErro('Informe um título com pelo menos 3 letras.');
      return;
    }
    if (mensagem.trim().length < 20) {
      setErro('O script principal precisa ter pelo menos 20 letras.');
      return;
    }

    const respostasValidas: RespostaScript[] = [];
    for (const resposta of respostas) {
      const pergunta = resposta.pergunta.trim();
      const texto = resposta.resposta.trim();
      if (!pergunta && !texto) continue;
      if (!pergunta || !texto) {
        setErro('Toda resposta precisa ter pergunta e resposta. Remova a linha vazia.');
        return;
      }
      respostasValidas.push({ pergunta, resposta: texto });
    }

    const ordem =
      script?.ordem ??
      scripts
        .filter((item) => item.situacao === situacao)
        .reduce((maior, item) => Math.max(maior, item.ordem), 0) + 1;

    const entrada: ScriptEntrada = {
      slug: script?.slug ?? slugificar(titulo),
      situacao,
      titulo: titulo.trim(),
      objetivo: objetivo.trim(),
      quando_usar: quandoUsar
        .split('\n')
        .map((item) => item.trim())
        .filter(Boolean),
      mensagem: mensagem.trim(),
      respostas: respostasValidas,
      relacionadas,
      dicas: dicas
        .split('\n')
        .map((item) => item.trim())
        .filter(Boolean),
      tags: tags
        .split(',')
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean),
      ordem,
    };

    setErro('');
    setSalvando(true);
    try {
      await salvarScript({ ...entrada, id: script?.id });
      await onSalvo(script ? 'Script atualizado.' : 'Script cadastrado.');
    } catch (e) {
      setErro((e as Error).message);
      setSalvando(false);
    }
  }

  return (
    <div className="modal-fundo" role="presentation" onClick={onFechar}>
      <form
        className="modal modal-script"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-script"
        onClick={(evento) => evento.stopPropagation()}
        onSubmit={enviar}
      >
        <h2 id="titulo-script">{script ? 'Editar script' : 'Novo script'}</h2>
        <p className="cliente-slug">
          O texto principal é a copy pronta. As respostas e dicas ajudam a conduzir a conversa
          sem improvisar.
        </p>

        {erro && <div className="aviso aviso-erro">{erro}</div>}

        <div className="grade">
          <div className="campo">
            <label htmlFor="script-situacao">Situação</label>
            <select
              id="script-situacao"
              value={situacao}
              onChange={(evento) => setSituacao(evento.target.value as SituacaoScript)}
            >
              {SITUACOES_SCRIPT.map((item) => (
                <option key={item.valor} value={item.valor}>
                  {item.rotulo}
                </option>
              ))}
            </select>
            <small>{descricaoSituacao(situacao)}</small>
          </div>

          <div className="campo">
            <label htmlFor="script-titulo">Título</label>
            <input
              id="script-titulo"
              value={titulo}
              onChange={(evento) => setTitulo(evento.target.value)}
              placeholder="Ex.: Primeiro contato no WhatsApp"
              autoFocus
            />
          </div>

          <div className="campo largura-total">
            <label htmlFor="script-objetivo">Objetivo</label>
            <input
              id="script-objetivo"
              value={objetivo}
              onChange={(evento) => setObjetivo(evento.target.value)}
              placeholder="O que esse script precisa conseguir?"
            />
          </div>

          <div className="campo largura-total">
            <label htmlFor="script-quando">Quando usar</label>
            <textarea
              id="script-quando"
              rows={3}
              value={quandoUsar}
              onChange={(evento) => setQuandoUsar(evento.target.value)}
              placeholder="Uma situação por linha."
            />
            <small>Uma situação por linha. Aparece no topo do script.</small>
          </div>

          <div className="campo largura-total">
            <label htmlFor="script-mensagem">Script principal</label>
            <textarea
              id="script-mensagem"
              rows={6}
              value={mensagem}
              onChange={(evento) => setMensagem(evento.target.value)}
              placeholder="Cole aqui a mensagem pronta para enviar."
            />
            <small>Use [nome], [negócio] e [link] como espaços para personalizar.</small>
          </div>
        </div>

        <div className="script-editor-respostas">
          <div className="script-editor-topo">
            <div>
              <h3>Respostas principais</h3>
              <p>Perguntas e objeções com a resposta pronta ao lado.</p>
            </div>
            <button
              className="btn btn-contorno btn-pequeno"
              type="button"
              onClick={() =>
                setRespostas((atual) => [...atual, { pergunta: '', resposta: '' }])
              }
            >
              + Adicionar resposta
            </button>
          </div>

          {respostas.map((resposta, indice) => (
            <div className="script-resposta-editor" key={indice}>
              <div className="campo">
                <label htmlFor={`script-pergunta-${indice}`}>Pergunta ou objeção</label>
                <input
                  id={`script-pergunta-${indice}`}
                  value={resposta.pergunta}
                  onChange={(evento) =>
                    atualizarResposta(indice, { pergunta: evento.target.value })
                  }
                  placeholder="Ex.: Quanto custa?"
                />
              </div>
              <div className="campo">
                <label htmlFor={`script-resposta-${indice}`}>Resposta</label>
                <textarea
                  id={`script-resposta-${indice}`}
                  rows={2}
                  value={resposta.resposta}
                  onChange={(evento) =>
                    atualizarResposta(indice, { resposta: evento.target.value })
                  }
                  placeholder="O que responder sem improvisar."
                />
              </div>
              <button
                className="btn btn-fantasma btn-pequeno"
                type="button"
                onClick={() =>
                  setRespostas((atual) => atual.filter((_, posicao) => posicao !== indice))
                }
                disabled={respostas.length === 1}
              >
                Remover
              </button>
            </div>
          ))}
        </div>

        <div className="grade">
          <div className="campo largura-total">
            <label htmlFor="script-dicas">Dicas</label>
            <textarea
              id="script-dicas"
              rows={3}
              value={dicas}
              onChange={(evento) => setDicas(evento.target.value)}
              placeholder="Uma dica por linha."
            />
          </div>

          <div className="campo">
            <label htmlFor="script-tags">Tags</label>
            <input
              id="script-tags"
              value={tags}
              onChange={(evento) => setTags(evento.target.value)}
              placeholder="whatsapp, objeção, preço"
            />
            <small>Separe por vírgula.</small>
          </div>

          <div className="campo">
            <label>Scripts relacionados</label>
            <small>
              {outros.length === 0
                ? 'Cadastre outro script para criar relações.'
                : 'Marque os que ajudam a continuar a conversa.'}
            </small>
          </div>

          {outros.length > 0 && (
            <div className="script-relacionadas-opcoes largura-total">
              {outros.map((item) => (
                <label className="script-check" key={item.id}>
                  <input
                    type="checkbox"
                    checked={relacionadas.includes(item.slug)}
                    onChange={() => alternarRelacionada(item.slug)}
                  />
                  <span>
                    <b>{item.titulo}</b>
                    <small>{rotuloSituacao(item.situacao)}</small>
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="modal-acoes">
          <button className="btn btn-fantasma" type="button" onClick={onFechar} disabled={salvando}>
            Cancelar
          </button>
          <button className="btn btn-primario" type="submit" disabled={salvando}>
            {salvando ? 'Salvando…' : script ? 'Salvar script' : 'Cadastrar script'}
          </button>
        </div>
      </form>
    </div>
  );
}

function ImportarScripts({
  scripts,
  onFechar,
  onSalvo,
}: {
  scripts: ScriptProspeccao[];
  onFechar: () => void;
  onSalvo: (mensagem: string) => Promise<void>;
}) {
  const [texto, setTexto] = useState('');
  const [modo, setModo] = useState<'adicionar' | 'substituir'>('adicionar');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  const resultado = useMemo(() => parsearImportacao(texto, scripts), [texto, scripts]);
  const pronto =
    texto.trim().length > 0 && resultado.scripts.length > 0 && resultado.erros.length === 0;

  function usarBibliotecaInicial() {
    setTexto(JSON.stringify(BIBLIOTECA_INICIAL, null, 2));
    setModo('adicionar');
    setErro('');
  }

  async function carregarArquivo(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    if (!arquivo) return;
    setErro('');
    try {
      setTexto(await arquivo.text());
    } catch {
      setErro('Não foi possível ler o arquivo. Verifique se é um JSON válido.');
    } finally {
      evento.target.value = '';
    }
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!pronto) {
      setErro('Corrija o JSON antes de importar.');
      return;
    }
    if (
      modo === 'substituir' &&
      !confirm(
        'Substituir toda a biblioteca? Os scripts atuais serão apagados e apenas os do JSON ficarão.',
      )
    ) {
      return;
    }

    setErro('');
    setSalvando(true);
    try {
      const resposta = await importarScripts(resultado.scripts, modo);
      await onSalvo(mensagemImportacao(resposta.adicionados, resposta.ignorados));
    } catch (e) {
      setErro((e as Error).message);
      setSalvando(false);
    }
  }

  return (
    <div className="modal-fundo" role="presentation" onClick={onFechar}>
      <form
        className="modal modal-script"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-importar"
        onClick={(evento) => evento.stopPropagation()}
        onSubmit={enviar}
      >
        <h2 id="titulo-importar">Importar scripts em massa</h2>
        <p className="cliente-slug">
          Cole uma lista JSON ou escolha um arquivo. Cada item precisa de situação, título e
          script principal; o resto é opcional.
        </p>

        {erro && <div className="aviso aviso-erro">{erro}</div>}

        <div className="script-import-acoes">
          <label className="btn btn-contorno btn-pequeno">
            Escolher arquivo
            <input
              type="file"
              accept=".json,application/json"
              onChange={(evento) => void carregarArquivo(evento)}
              hidden
            />
          </label>
          <button
            className="btn btn-fantasma btn-pequeno"
            type="button"
            onClick={usarBibliotecaInicial}
          >
            Usar biblioteca inicial
          </button>
          <button
            className="btn btn-fantasma btn-pequeno"
            type="button"
            onClick={() =>
              baixarJson('flowize-scripts-exemplo.json', BIBLIOTECA_INICIAL)
            }
          >
            Baixar exemplo
          </button>
        </div>

        <div className="campo">
          <label htmlFor="script-json">JSON dos scripts</label>
          <textarea
            id="script-json"
            className="script-json"
            rows={12}
            value={texto}
            onChange={(evento) => setTexto(evento.target.value)}
            placeholder='Cole aqui uma lista como [ { "situacao": "primeiro-contato", "titulo": "…", "mensagem": "…" } ]'
            spellCheck={false}
          />
        </div>

        {texto.trim().length > 0 && (
          <div
            className={`script-import-status ${
              resultado.erros.length > 0 || resultado.scripts.length === 0
                ? 'script-import-erro'
                : ''
            }`}
          >
            {resultado.erros.length > 0 ? (
              <>
                <strong>Corrija antes de importar:</strong>
                <ul>
                  {resultado.erros.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </>
            ) : resultado.scripts.length === 0 ? (
              <strong>A lista está vazia. Inclua pelo menos um script para importar.</strong>
            ) : (
              <>
                <strong>
                  {plural(resultado.scripts.length, 'script válido', 'scripts válidos')} ·{' '}
                  {plural(
                    new Set(resultado.scripts.map((item) => item.situacao)).size,
                    'situação',
                    'situações',
                  )}
                </strong>
                <ul>
                  {resultado.scripts.slice(0, 5).map((item) => (
                    <li key={item.slug}>
                      {item.titulo} <span>· {rotuloSituacao(item.situacao)}</span>
                    </li>
                  ))}
                  {resultado.scripts.length > 5 && (
                    <li>e mais {resultado.scripts.length - 5}…</li>
                  )}
                </ul>
              </>
            )}
          </div>
        )}

        <div className="script-import-modo">
          <label className="inline">
            <input
              type="radio"
              name="modo-importacao"
              checked={modo === 'adicionar'}
              onChange={() => setModo('adicionar')}
            />
            <span>
              <b>Adicionar à biblioteca</b>
              <small>Ignora scripts que já usam o mesmo slug.</small>
            </span>
          </label>
          <label className="inline">
            <input
              type="radio"
              name="modo-importacao"
              checked={modo === 'substituir'}
              onChange={() => setModo('substituir')}
            />
            <span>
              <b>Substituir a biblioteca</b>
              <small>Apaga os scripts atuais antes de importar.</small>
            </span>
          </label>
        </div>

        <details className="script-formato">
          <summary>Formato esperado</summary>
          <pre>{`[
  {
    "situacao": "primeiro-contato",
    "titulo": "Primeiro contato no WhatsApp",
    "objetivo": "Conseguir uma resposta",
    "quando_usar": ["Lead frio do Maps"],
    "mensagem": "Oi, [nome]! …",
    "respostas": [
      { "pergunta": "Quanto custa?", "resposta": "…" }
    ],
    "relacionadas": ["proposta-preco"],
    "dicas": ["Personalize o nome."],
    "tags": ["whatsapp"]
  }
]`}</pre>
          <p>
            A situação aceita o slug ou o nome. Relacionadas podem usar o slug ou o título de
            outro script, do lote ou da biblioteca atual. Datas e IDs são gerados na importação.
          </p>
        </details>

        <div className="modal-acoes">
          <button className="btn btn-fantasma" type="button" onClick={onFechar} disabled={salvando}>
            Cancelar
          </button>
          <button className="btn btn-primario" type="submit" disabled={!pronto || salvando}>
            {salvando
              ? 'Importando…'
              : resultado.scripts.length > 0
                ? `Importar ${plural(resultado.scripts.length, 'script', 'scripts')}`
                : 'Importar'}
          </button>
        </div>
      </form>
    </div>
  );
}
