import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { MOLDES, type Molde } from '../lib/moldes';
import {
  lerDataset,
  montarDataset,
  PREVIEW_URL,
  rotuloEstrutura,
  urlPreview,
  type PlaygroundDados,
} from '../lib/playground';

type Campo = { chave: string; rotulo: string; tipo: string; valor: string };
type Foto = { chave: string; rotulo: string; valor: string };
type Cor = { chave: string; rotulo: string; valor: string };

type MensagemPreview = {
  fonte: 'flowize-preview';
  tipo: 'pronto';
  molde: string;
  estrutura: string;
  campos: Campo[];
  fotos: Foto[];
  cores: Cor[];
  dados?: PlaygroundDados;
};

const CORES_ORDEM = ['destaque', 'textoDestaque', 'capa', 'fundo', 'texto', 'superficie'];

function ordemCor(chave: string): number {
  const indice = CORES_ORDEM.indexOf(chave);
  return indice === -1 ? CORES_ORDEM.length : indice;
}

/** O seletor nativo só aceita #rrggbb; o texto livre continua no campo ao lado. */
function corHex(valor: string): string {
  const limpo = (valor || '').trim();
  return /^#[0-9a-f]{6}$/i.test(limpo) ? limpo : '#000000';
}

function nomeArquivo(molde: string): string {
  const dia = new Date().toISOString().slice(0, 10);
  return `flowize-${molde}-${dia}.json`;
}

export default function Playground() {
  const [moldeAberto, setMoldeAberto] = useState<Molde | null>(null);
  const [dados, setDados] = useState<PlaygroundDados | null>(null);
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [cores, setCores] = useState<Cor[]>([]);
  const [pronto, setPronto] = useState(false);
  const [painelAberto, setPainelAberto] = useState(true);
  const [datasetAberto, setDatasetAberto] = useState(false);
  const [textoDataset, setTextoDataset] = useState('');
  const [erroDataset, setErroDataset] = useState('');
  const [aviso, setAviso] = useState('');

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const pendenteRef = useRef<{ molde: string; dados: PlaygroundDados } | null>(null);

  const postar = useCallback((valores: PlaygroundDados) => {
    iframeRef.current?.contentWindow?.postMessage(
      { fonte: 'flowize-playground', tipo: 'aplicar', dados: valores },
      '*',
    );
  }, []);

  function abrir(molde: Molde) {
    pendenteRef.current = null;
    setMoldeAberto(molde);
    setDados(null);
    setFotos([]);
    setCores([]);
    setPronto(false);
    setPainelAberto(true);
    setAviso('');
    setErroDataset('');
  }

  function voltar() {
    setMoldeAberto(null);
    setDados(null);
    setPronto(false);
    setFotos([]);
    setCores([]);
    pendenteRef.current = null;
  }

  useEffect(() => {
    function receber(evento: MessageEvent) {
      const mensagem = evento.data as MensagemPreview;
      if (!mensagem || mensagem.fonte !== 'flowize-preview' || mensagem.tipo !== 'pronto') return;
      if (!moldeAberto || mensagem.molde !== moldeAberto.slug) return;

      setFotos(mensagem.fotos ?? []);
      setCores((mensagem.cores ?? []).slice().sort((a, b) => ordemCor(a.chave) - ordemCor(b.chave)));
      setPronto(true);

      const pendente = pendenteRef.current;
      if (pendente && pendente.molde === mensagem.molde) {
        pendenteRef.current = null;
        setDados(pendente.dados);
        postar(pendente.dados);
        return;
      }

      if (mensagem.dados) setDados(mensagem.dados);
    }

    window.addEventListener('message', receber);
    return () => window.removeEventListener('message', receber);
  }, [moldeAberto, postar]);

  useEffect(() => {
    if (!aviso) return;
    const timer = window.setTimeout(() => setAviso(''), 5000);
    return () => window.clearTimeout(timer);
  }, [aviso]);

  function atualizar(parcial: Partial<PlaygroundDados>) {
    if (!dados) return;
    const proximo = { ...dados, ...parcial };
    setDados(proximo);
    postar(proximo);
  }

  function atualizarCor(chave: string, valor: string) {
    if (!dados) return;
    atualizar({ cores: { ...dados.cores, [chave]: valor } });
  }

  function atualizarFoto(chave: string, valor: string) {
    if (!dados) return;
    atualizar({ fotos: { ...dados.fotos, [chave]: valor } });
  }

  function aoCarregarFrame() {
    iframeRef.current?.contentWindow?.postMessage(
      { fonte: 'flowize-playground', tipo: 'catalogo' },
      '*',
    );
  }

  function abrirDataset() {
    if (!moldeAberto || !dados) return;
    setTextoDataset(JSON.stringify(montarDataset(moldeAberto.slug, dados), null, 2));
    setErroDataset('');
    setDatasetAberto(true);
  }

  function baixarDataset() {
    if (!moldeAberto) return;
    const blob = new Blob([textoDataset], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = nomeArquivo(moldeAberto.slug);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function copiarDataset() {
    try {
      await navigator.clipboard.writeText(textoDataset);
      setAviso('JSON copiado para a área de transferência.');
    } catch {
      setErroDataset('O navegador não deixou copiar. Use o botão de baixar.');
    }
  }

  function importarArquivo(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = '';
    if (!arquivo) return;

    const leitor = new FileReader();
    leitor.onload = () => {
      setTextoDataset(String(leitor.result ?? ''));
      setErroDataset('');
    };
    leitor.onerror = () => setErroDataset('Não foi possível ler o arquivo.');
    leitor.readAsText(arquivo);
  }

  function aplicarDataset() {
    try {
      const dataset = lerDataset(textoDataset);
      const destino = MOLDES.find((molde) => molde.slug === dataset.molde && molde.pronto);
      if (!destino) {
        throw new Error(`O molde "${dataset.molde}" não existe ou ainda não está pronto.`);
      }

      setErroDataset('');
      setDatasetAberto(false);

      if (moldeAberto?.slug === destino.slug) {
        setDados(dataset.dados);
        postar(dataset.dados);
        setAviso('Dataset aplicado na prévia.');
        return;
      }

      abrir(destino);
      pendenteRef.current = { molde: destino.slug, dados: dataset.dados };
      setAviso(`Dataset carregado no molde ${destino.nome}.`);
    } catch (erro) {
      setErroDataset(erro instanceof Error ? erro.message : 'Não foi possível ler o dataset.');
    }
  }

  const fotosExtras = fotos.filter((foto) => foto.chave !== 'hero' && foto.chave !== 'pattern');
  const moldes = MOLDES.filter((molde) => molde.pronto);

  return (
    <>
      <div className="pagina-topo">
        <div>
          <h1>Playground de moldes</h1>
          <p>
            Abra um modelo, teste cores, títulos e imagens ao vivo e guarde tudo num JSON. Nada é
            publicado nem salvo no banco.
          </p>
        </div>
        <div className="acoes">
          <span className="pg-selo">{moldes.length} moldes prontos</span>
        </div>
      </div>

      <div className="pg-grade">
        {moldes.map((molde) => (
          <button
            key={molde.slug}
            type="button"
            className="pg-card"
            onClick={() => abrir(molde)}
            aria-label={`Abrir a prévia de ${molde.nome}`}
          >
            <span
              className="pg-card-arte"
              style={{
                backgroundColor: molde.cores.capa ?? '#14100d',
                backgroundImage: `url(${PREVIEW_URL}${molde.arte.pattern})`,
                color: molde.cores.textoDestaque ?? '#fff8f2',
              }}
            >
              <img src={`${PREVIEW_URL}${molde.arte.hero}`} alt="" loading="lazy" />
            </span>
            <span className="pg-card-info">
              <span className="pg-card-topo">
                <b>{molde.nome}</b>
                <em>{molde.pacote === 'completo' ? 'Completo' : 'Simples'}</em>
              </span>
              <span className="pg-card-nicho">
                {molde.nicho} · {rotuloEstrutura(molde.estrutura)}
              </span>
              <span className="pg-card-swatches" aria-hidden="true">
                {['destaque', 'capa', 'fundo', 'texto'].map((chave) => (
                  <i key={chave} style={{ background: molde.cores[chave] ?? '#888' }} />
                ))}
              </span>
            </span>
          </button>
        ))}
      </div>

      {moldeAberto && (
        <div className="pg-overlay">
          <iframe
            ref={iframeRef}
            className="pg-frame"
            src={urlPreview(moldeAberto.slug)}
            title={`Prévia de ${moldeAberto.nome}`}
            onLoad={aoCarregarFrame}
          />

          <div className="pg-topo">
            <button type="button" className="pg-voltar" onClick={voltar}>
              ← Moldes
            </button>
            <div className="pg-topo-nome">
              <b>{moldeAberto.nome}</b>
              <span>
                {moldeAberto.nicho} · {rotuloEstrutura(moldeAberto.estrutura)} ·{' '}
                {moldeAberto.pacote === 'completo' ? 'Completo' : 'Simples'}
              </span>
            </div>
            <div className="pg-topo-acoes">
              <button
                type="button"
                className={`pg-botao${painelAberto ? ' pg-botao-ativo' : ''}`}
                onClick={() => setPainelAberto((aberto) => !aberto)}
              >
                {painelAberto ? 'Esconder variáveis' : 'Variáveis'}
              </button>
              <button
                type="button"
                className="pg-botao"
                onClick={abrirDataset}
                disabled={!dados}
              >
                Dataset JSON
              </button>
              <a
                className="pg-botao"
                href={urlPreview(moldeAberto.slug)}
                target="_blank"
                rel="noopener"
              >
                Abrir ↗
              </a>
              <button
                type="button"
                className="pg-botao pg-fechar"
                onClick={voltar}
                aria-label="Fechar prévia"
              >
                ×
              </button>
            </div>
          </div>

          {!pronto && (
            <div className="pg-carregando">
              <span />
              Carregando prévia…
            </div>
          )}

          {painelAberto && dados && (
            <aside className="pg-painel" aria-label="Variáveis da prévia">
              <div className="pg-painel-topo">
                <div>
                  <b>Variáveis</b>
                  <span>Tudo aplica ao vivo</span>
                </div>
                <button
                  type="button"
                  className="pg-fechar-painel"
                  onClick={() => setPainelAberto(false)}
                  aria-label="Fechar variáveis"
                >
                  ×
                </button>
              </div>

              <section className="pg-grupo">
                <h3>Textos</h3>
                <label className="pg-campo">
                  <span>Nome do cardápio</span>
                  <input
                    value={dados.nome}
                    onChange={(e) => atualizar({ nome: e.target.value })}
                  />
                </label>
                <label className="pg-campo">
                  <span>Slogan</span>
                  <input
                    value={dados.slogan}
                    placeholder="Uma frase curta da casa"
                    onChange={(e) => atualizar({ slogan: e.target.value })}
                  />
                </label>
                <label className="pg-campo">
                  <span>Endereço</span>
                  <input
                    value={dados.endereco}
                    placeholder="Rua, número e bairro"
                    onChange={(e) => atualizar({ endereco: e.target.value })}
                  />
                </label>
                <div className="pg-dupla">
                  <label className="pg-campo">
                    <span>Tempo de entrega</span>
                    <input
                      value={dados.tempo}
                      placeholder="30–45 min"
                      onChange={(e) => atualizar({ tempo: e.target.value })}
                    />
                  </label>
                  <label className="pg-campo">
                    <span>Taxa (R$)</span>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={dados.taxa}
                      onChange={(e) => atualizar({ taxa: Number(e.target.value) || 0 })}
                    />
                  </label>
                </div>
                <label className="pg-campo">
                  <span>WhatsApp (só no dataset)</span>
                  <input
                    value={dados.whatsapp}
                    placeholder="5511999999999"
                    onChange={(e) => atualizar({ whatsapp: e.target.value })}
                  />
                </label>
              </section>

              <section className="pg-grupo">
                <h3>Imagens</h3>
                <label className="pg-campo">
                  <span>Logo (vazio usa as iniciais)</span>
                  <input
                    value={dados.logo}
                    placeholder="https://… ou /moldes/…/logo.svg"
                    onChange={(e) => atualizar({ logo: e.target.value })}
                  />
                </label>
                <label className="pg-campo">
                  <span>Arte do herói</span>
                  <input
                    value={dados.hero}
                    placeholder="https://… ou /moldes/…/hero.svg"
                    onChange={(e) => atualizar({ hero: e.target.value })}
                  />
                </label>
                <label className="pg-campo">
                  <span>Padrão de fundo</span>
                  <input
                    value={dados.pattern}
                    placeholder="https://… ou /moldes/…/pattern.svg"
                    onChange={(e) => atualizar({ pattern: e.target.value })}
                  />
                </label>

                {fotosExtras.length > 0 && (
                  <>
                    <p className="pg-subtitulo">Fotos dos destaques</p>
                    {fotosExtras.map((foto) => (
                      <label className="pg-campo" key={foto.chave}>
                        <span>{foto.rotulo}</span>
                        <input
                          value={dados.fotos[foto.chave] ?? ''}
                          placeholder="Cole o link da foto"
                          onChange={(e) => atualizarFoto(foto.chave, e.target.value)}
                        />
                      </label>
                    ))}
                  </>
                )}
                <small className="pg-dica">
                  Cole links completos (https://…) ou caminhos do próprio site (/exemplos/…).
                </small>
              </section>

              <section className="pg-grupo">
                <h3>Cores</h3>
                {cores.map((cor) => {
                  const valor = dados.cores[cor.chave] ?? cor.valor;
                  return (
                    <div className="pg-cor" key={cor.chave}>
                      <input
                        type="color"
                        value={corHex(valor)}
                        onChange={(e) => atualizarCor(cor.chave, e.target.value)}
                        aria-label={`Selecionar ${cor.rotulo}`}
                      />
                      <div>
                        <b>{cor.rotulo}</b>
                        <input
                          value={valor}
                          spellCheck={false}
                          onChange={(e) => atualizarCor(cor.chave, e.target.value)}
                        />
                      </div>
                    </div>
                  );
                })}
              </section>
            </aside>
          )}
        </div>
      )}

      {datasetAberto && (
        <div
          className="modal-fundo pg-modal-fundo"
          role="presentation"
          onMouseDown={(evento) => {
            if (evento.target === evento.currentTarget) setDatasetAberto(false);
          }}
        >
          <div
            className="modal pg-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pg-dataset-titulo"
          >
            <h2 id="pg-dataset-titulo">Dataset do playground</h2>
            <p>
              Baixe, copie ou edite o JSON. Ao carregar um arquivo de outro molde, a prévia troca
              sozinha e aplica os valores.
            </p>

            <textarea
              className="pg-json"
              value={textoDataset}
              spellCheck={false}
              onChange={(e) => setTextoDataset(e.target.value)}
              aria-label="Conteúdo do dataset em JSON"
            />

            {erroDataset && <div className="aviso aviso-erro">{erroDataset}</div>}

            <label className="pg-upload">
              <input type="file" accept="application/json,.json" onChange={importarArquivo} />
              Carregar arquivo .json
            </label>

            <div className="modal-acoes">
              <button
                className="btn btn-fantasma"
                type="button"
                onClick={() => setDatasetAberto(false)}
              >
                Fechar
              </button>
              <button className="btn btn-contorno" type="button" onClick={baixarDataset}>
                Baixar
              </button>
              <button className="btn btn-contorno" type="button" onClick={copiarDataset}>
                Copiar
              </button>
              <button className="btn btn-primario" type="button" onClick={aplicarDataset}>
                Aplicar JSON
              </button>
            </div>
          </div>
        </div>
      )}

      {aviso && (
        <div className="pg-aviso" role="status">
          <span>{aviso}</span>
          <button type="button" onClick={() => setAviso('')} aria-label="Fechar aviso">
            ×
          </button>
        </div>
      )}
    </>
  );
}
