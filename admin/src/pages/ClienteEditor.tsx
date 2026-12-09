import { useEffect, useState, type ChangeEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import BannersEditor from '../components/BannersEditor';
import CardapioEditor from '../components/CardapioEditor';
import ResultadoTeste from '../components/ResultadoTeste';
import SeloStatus from '../components/SeloStatus';
import {
  enviarFoto,
  excluirCliente,
  listarVisitas,
  marcarLeadConvertido,
  obterCliente,
  publicar,
  registrarPagamento,
  salvarCliente,
} from '../lib/db';
import { hojeISO, somarDias } from '../lib/datas';
import { dataHora, money, numero, slugify } from '../lib/format';
import { moldesDoPacote } from '../lib/moldes';
import { menuConfigSchema } from '../lib/schema';
import { SITE_HOST } from '../lib/site';
import type {
  Cliente,
  ClienteEntrada,
  Lead,
  ModoEntrega,
  Pacote,
  Status,
  Visita,
} from '../lib/types';

type Aba = 'dados' | 'cardapio' | 'financeiro';

const CORES: Array<{ chave: string; rotulo: string; padrao: string }> = [
  { chave: 'destaque', rotulo: 'Destaque', padrao: '#d62828' },
  { chave: 'textoDestaque', rotulo: 'Texto do destaque', padrao: '#ffffff' },
  { chave: 'capa', rotulo: 'Capa (completo)', padrao: '#1c1210' },
  { chave: 'fundo', rotulo: 'Fundo (simples)', padrao: '#ffffff' },
  { chave: 'texto', rotulo: 'Texto (simples)', padrao: '#1d1d1b' },
  { chave: 'superficie', rotulo: 'Superfície (simples)', padrao: '#eef4f0' },
];

function vazio(): ClienteEntrada {
  return {
    slug: '',
    nome: '',
    slogan: null,
    pacote: 'simples',
    status: 'teste',
    teste_ate: somarDias(hojeISO(), 15),
    manutencao: false,
    splash: true,
    banners: [],
    faixa: null,
    logo: null,
    molde: null,
    whatsapp: '',
    instagram: null,
    endereco: null,
    maps_url: null,
    tempo: null,
    taxa: 0,
    taxa_modo: 'desativado',
    taxa_km: 0,
    horario: { abre: '18:00', fecha: '23:00' },
    pagamentos: ['Pix', 'Cartão na entrega', 'Dinheiro'],
    cores: { destaque: '#d62828', textoDestaque: '#ffffff' },
    categorias: [{ nome: 'Cardápio', itens: [{ nome: 'Novo item', preco: 0 }] }],
    analytics_website_id: null,
    dia_vencimento: 10,
    valor_mensal: null,
    paid_until: null,
    notas: null,
  };
}

function deCliente(cliente: Cliente): ClienteEntrada {
  const copia = { ...cliente } as Partial<Cliente>;
  delete copia.id;
  delete copia.created_at;
  delete copia.updated_at;
  delete copia.published_at;
  return {
    ...vazio(),
    ...copia,
    splash: copia.splash ?? true,
    banners: copia.banners ?? [],
    faixa: copia.faixa ?? null,
    // Registros antigos não tinham o modo; o valor da taxa define o padrão.
    taxa_modo: copia.taxa_modo ?? ((copia.taxa ?? 0) > 0 ? 'fixo' : 'desativado'),
    taxa_km: copia.taxa_km ?? 0,
  } as ClienteEntrada;
}

/** Cliente novo a partir de um lead: aproveita nome, contato e bairro. */
function deLead(lead: Lead): ClienteEntrada {
  return {
    ...vazio(),
    nome: lead.nome,
    slug: slugify(lead.nome),
    whatsapp: lead.telefone ?? '',
    instagram: lead.instagram,
    maps_url: lead.maps_url,
    endereco: lead.bairro,
    notas: lead.notas,
  };
}

export default function ClienteEditor() {
  const { id } = useParams<{ id: string }>();
  const navegar = useNavigate();
  const local = useLocation();
  const novo = !id || id === 'novo';

  const lead = novo ? ((local.state as { lead?: Lead } | null)?.lead ?? null) : null;

  const [dados, setDados] = useState<ClienteEntrada | null>(() =>
    novo ? (lead ? deLead(lead) : vazio()) : null,
  );
  const [clienteId, setClienteId] = useState<string | undefined>(novo ? undefined : id);
  const [publicadoEm, setPublicadoEm] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(!novo);
  const [aba, setAba] = useState<Aba>('dados');
  const [erro, setErro] = useState('');
  const [erros, setErros] = useState<string[]>([]);
  const [aviso, setAviso] = useState('');
  const [sujo, setSujo] = useState(novo);
  /** Depois que o link é editado à mão (ou o cliente já existe), o nome não o sobrescreve. */
  const [slugManual, setSlugManual] = useState(!novo);
  const [salvando, setSalvando] = useState(false);
  const [publicando, setPublicando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [visitas, setVisitas] = useState<Visita[]>([]);
  const [logoEnviando, setLogoEnviando] = useState(false);
  const [modalCliente, setModalCliente] = useState(false);
  const [convPacote, setConvPacote] = useState<Pacote>('completo');
  const [convInstalacao, setConvInstalacao] = useState('198');
  const [convMensalidade, setConvMensalidade] = useState('59');
  const [convPagoEm, setConvPagoEm] = useState(hojeISO());

  useEffect(() => {
    if (novo || !id) return;
    let ativo = true;

    obterCliente(id)
      .then((cliente) => {
        if (!ativo) return;
        if (!cliente) {
          setErro('Cliente não encontrado.');
          return;
        }
        setDados(deCliente(cliente));
        setSlugManual(true);
        setPublicadoEm(cliente.published_at);
      })
      .catch((e: Error) => {
        if (ativo) setErro(e.message);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    // O resumo do teste depende do contador próprio; se a migration ainda não
    // rodou, o cartão fica zerado em vez de quebrar o perfil.
    listarVisitas(30)
      .then((todas) => {
        if (ativo) setVisitas(todas.filter((visita) => visita.client_id === id));
      })
      .catch(() => {
        /* sem contador, sem gráfico */
      });

    return () => {
      ativo = false;
    };
  }, [id, novo]);

  function atualizar(mudanca: Partial<ClienteEntrada>) {
    setDados((atual) => (atual ? { ...atual, ...mudanca } : atual));
    setSujo(true);
    setAviso('');
  }

  async function salvar() {
    if (!dados) return;

    setErro('');
    setErros([]);
    setAviso('');

    const slug = (dados.slug.trim() || slugify(dados.nome)).toLowerCase();

    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
      setErros([
        'Link inválido: use apenas letras minúsculas, números e hífen (ex.: pizzaria-do-joao).',
      ]);
      setAba('dados');
      return;
    }

    // O teste pode usar qualquer pacote; o molde acompanha a escolha.
    const pacote = dados.pacote;
    const molde = dados.molde;

    const validacao = menuConfigSchema.safeParse({
      pacote,
      status: dados.status,
      teste_ate: dados.teste_ate || undefined,
      manutencao: dados.manutencao,
      splash: dados.splash,
      banners: dados.banners,
      faixa: dados.faixa?.trim() || undefined,
      nome: dados.nome.trim(),
      slogan: dados.slogan?.trim() || undefined,
      logo: dados.logo?.trim() || undefined,
      molde: molde || undefined,
      endereco: dados.endereco?.trim() || undefined,
      maps_url: dados.maps_url?.trim() || undefined,
      analytics_website_id: dados.analytics_website_id?.trim() || undefined,
      whatsapp: dados.whatsapp.replace(/\D/g, ''),
      instagram: dados.instagram?.trim() || undefined,
      tempo: dados.tempo?.trim() || undefined,
      taxa: dados.taxa ?? undefined,
      taxa_modo: dados.taxa_modo,
      taxa_km: dados.taxa_km,
      horario: dados.horario ?? undefined,
      pagamentos: dados.pagamentos.filter(Boolean),
      cores: dados.cores,
      categorias: dados.categorias,
    });

    if (!validacao.success) {
      setErros(
        validacao.error.issues.map((problema) => {
          const caminho = problema.path.join('.');
          return caminho ? `${caminho}: ${problema.message}` : problema.message;
        }),
      );
      return;
    }

    setSalvando(true);
    try {
      const salvo = await salvarCliente({ ...dados, slug, pacote, molde, id: clienteId });
      setDados(deCliente(salvo));
      setClienteId(salvo.id);
      setSlugManual(true);
      setPublicadoEm(salvo.published_at);
      setSujo(false);
      setAviso('Cliente salvo.');
      if (!clienteId) {
        if (lead) {
          try {
            await marcarLeadConvertido(lead.id, salvo.id);
          } catch {
            setAviso('Cliente salvo. O lead não foi marcado como cliente — ajuste na aba Leads.');
          }
        }
        navegar(`/clientes/${salvo.id}`, { replace: true });
      }
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setSalvando(false);
    }
  }

  /** Aplica uma mudança e persiste na hora (ações do teste). */
  async function aplicar(mudanca: Partial<ClienteEntrada>, mensagem: string) {
    if (!dados || !clienteId) {
      setErro('Salve o cliente antes de usar esta ação.');
      return;
    }

    const proximo = { ...dados, ...mudanca };
    setErro('');
    setSalvando(true);

    try {
      const salvo = await salvarCliente({
        ...proximo,
        slug: proximo.slug.trim().toLowerCase(),
        id: clienteId,
      });
      setDados(deCliente(salvo));
      setSujo(false);
      setAviso(mensagem);
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setSalvando(false);
    }
  }

  /** Fecha o ciclo do teste: vira cliente, registra instalação + 1ª mensalidade. */
  async function tornarCliente() {
    if (!dados || !clienteId) return;

    const mensalidade = Number(convMensalidade) || 59;
    const instalacao = Number(convInstalacao) || (convPacote === 'completo' ? 198 : 147);
    const pagoEm = convPagoEm;
    const novoPaidUntil = somarDias(pagoEm, 30);

    setErro('');
    setSalvando(true);

    try {
      const salvo = await salvarCliente({
        ...dados,
        slug: dados.slug.trim().toLowerCase(),
        id: clienteId,
        status: 'ativo',
        pacote: convPacote,
        // Molde de um pacote não vale no outro.
        molde: convPacote === dados.pacote ? dados.molde : null,
        valor_mensal: mensalidade,
      });

      await registrarPagamento({
        cliente: salvo,
        valor: instalacao + mensalidade,
        pagoEm,
        referencia: 'Instalação + 1ª mensalidade',
        novoPaidUntil,
      });

      const atualizado = await obterCliente(clienteId);
      if (atualizado) setDados(deCliente(atualizado));
      setSujo(false);
      setModalCliente(false);
      setAviso(
        `Cliente ativado. ${money(instalacao)} de instalação + ${money(
          mensalidade,
        )} da 1ª mensalidade registrados.`,
      );
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setSalvando(false);
    }
  }

  async function aoPublicar() {
    setErro('');
    setAviso('');
    setPublicando(true);
    try {
      setAviso(await publicar());
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setPublicando(false);
    }
  }

  async function aoExcluir() {
    if (!clienteId) return;
    if (!confirm(`Excluir "${dados?.nome}"? Essa ação não pode ser desfeita.`)) return;

    setExcluindo(true);
    try {
      await excluirCliente(clienteId);
      navegar('/clientes', { replace: true });
    } catch (e) {
      setErro((e as Error).message);
      setExcluindo(false);
    }
  }

  async function subirLogo(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = '';
    if (!arquivo) return;

    setErro('');
    setLogoEnviando(true);
    try {
      const url = await enviarFoto(arquivo, dados?.slug || 'logo');
      atualizar({ logo: url });
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setLogoEnviando(false);
    }
  }

  if (carregando) {
    return <p className="vazio">Carregando cliente…</p>;
  }

  if (!dados) {
    return (
      <>
        <div className="aviso aviso-erro">{erro || 'Cliente não encontrado.'}</div>
        <Link className="btn btn-contorno" to="/clientes">
          Voltar para clientes
        </Link>
      </>
    );
  }

  const pacoteMolde = dados.pacote;
  const moldes = moldesDoPacote(pacoteMolde);

  return (
    <>
      <div className="barra-editor">
        <div>
          <Link className="voltar" to="/clientes">
            ← Clientes
          </Link>
          <h1 style={{ marginTop: 6 }}>{novo ? 'Novo cliente' : dados.nome || 'Cliente'}</h1>
          <div style={{ marginTop: 6, display: 'flex', gap: 8, alignItems: 'center' }}>
            <SeloStatus status={dados.status} manutencao={dados.manutencao} />
            <span className="cliente-slug">/{dados.slug || 'sem-link'}</span>
          </div>
        </div>

        <div className="acoes">
          <button
            className="btn btn-contorno"
            type="button"
            onClick={aoPublicar}
            disabled={publicando || sujo}
            title={sujo ? 'Salve antes de publicar' : 'Disparar o build do site'}
          >
            {publicando ? 'Publicando…' : 'Publicar site'}
          </button>
          <button className="btn btn-primario" type="button" onClick={salvar} disabled={salvando}>
            {salvando ? 'Salvando…' : 'Salvar'}
          </button>
        </div>
      </div>

      {erro && <div className="aviso aviso-erro">{erro}</div>}
      {aviso && <div className="aviso aviso-ok">{aviso}</div>}
      {erros.length > 0 && (
        <div className="aviso aviso-erro">
          <strong>Confira antes de salvar:</strong>
          <ul>
            {erros.map((mensagem) => (
              <li key={mensagem}>{mensagem}</li>
            ))}
          </ul>
        </div>
      )}

      {lead && (
        <div className="aviso aviso-info">
          Vindo do lead <strong>{lead.nome}</strong>. Ao salvar, ele é marcado como cliente.
        </div>
      )}

      <div className="abas" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'dados'}
          onClick={() => setAba('dados')}
        >
          Dados
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'cardapio'}
          onClick={() => setAba('cardapio')}
        >
          Cardápio
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={aba === 'financeiro'}
          onClick={() => setAba('financeiro')}
        >
          Financeiro e notas
        </button>
      </div>

      {aba === 'dados' && (
        <div className="cartao">
          {(dados.status === 'teste' || dados.teste_ate) && (
            <>
              <ResultadoTeste nome={dados.nome || 'Tester'} testeAte={dados.teste_ate} visitas={visitas} />
              <div className="teste-acoes">
                <button
                  className="btn btn-primario"
                  type="button"
                  onClick={() => setModalCliente(true)}
                  disabled={!clienteId || salvando}
                >
                  Tornar cliente
                </button>
                <button
                  className="btn btn-contorno"
                  type="button"
                  onClick={() => aplicar({ manutencao: true }, 'Manutenção ativada.')}
                  disabled={!clienteId || salvando || dados.manutencao}
                >
                  Ativar manutenção
                </button>
                <button
                  className="btn btn-fantasma"
                  type="button"
                  onClick={() => aplicar({ status: 'inativo' }, 'Cardápio desativado.')}
                  disabled={!clienteId || salvando || dados.status === 'inativo'}
                >
                  Desativar
                </button>
              </div>
            </>
          )}

          <div className="grade">
            <div className="campo">
              <label htmlFor="nome">Nome do negócio</label>
              <input
                id="nome"
                value={dados.nome}
                onChange={(e) => {
                  const nome = e.target.value;
                  atualizar({
                    nome,
                    ...(slugManual ? {} : { slug: slugify(nome) }),
                  });
                }}
                placeholder="Ex.: Pizzaria do João"
              />
            </div>

            <div className="campo">
              <label htmlFor="slug">Link do cardápio</label>
              <div className="inline">
                <span className="cliente-slug">{SITE_HOST}/</span>
                <input
                  id="slug"
                  value={dados.slug}
                  onChange={(e) => {
                    const slug = e.target.value.toLowerCase();
                    // Campo vazio volta a acompanhar o nome automaticamente.
                    setSlugManual(slug.trim().length > 0);
                    atualizar({ slug });
                  }}
                  placeholder="pizzaria-do-joao"
                />
                <button
                  className="btn btn-fantasma btn-pequeno"
                  type="button"
                  title="Gerar o link a partir do nome"
                  onClick={() => {
                    setSlugManual(false);
                    atualizar({ slug: slugify(dados.nome) });
                  }}
                >
                  Gerar
                </button>
              </div>
              <small>O link acompanha o nome até você editá-lo à mão.</small>
            </div>

            <div className="campo largura-total">
              <label htmlFor="slogan">Slogan</label>
              <input
                id="slogan"
                value={dados.slogan ?? ''}
                onChange={(e) => atualizar({ slogan: e.target.value || null })}
                placeholder="Ex.: Forno a lenha de verdade"
              />
            </div>

            <div className="campo largura-total">
              <label htmlFor="logo">Logo</label>
              <div className="foto-campo">
                {dados.logo ? (
                  <img className="foto-previa" src={dados.logo} alt="" />
                ) : (
                  <span className="foto-previa" aria-hidden="true" />
                )}
                <input
                  id="logo"
                  type="text"
                  value={dados.logo ?? ''}
                  placeholder="https://…"
                  onChange={(e) => atualizar({ logo: e.target.value || null })}
                />
                <label className="btn btn-contorno btn-pequeno upload">
                  {logoEnviando ? 'Enviando…' : 'Enviar'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={subirLogo}
                    disabled={logoEnviando}
                  />
                </label>
              </div>
              <small>Sem logo, o cardápio usa as iniciais do nome.</small>
            </div>

            <div className="campo">
              <label htmlFor="pacote">Pacote</label>
              <select
                id="pacote"
                value={dados.pacote}
                onChange={(e) =>
                  atualizar({ pacote: e.target.value as Pacote, molde: null })
                }
              >
                <option value="simples">Simples</option>
                <option value="completo">Completo</option>
              </select>
              {dados.status === 'teste' && (
                <small>O teste pode usar o Simples ou o Completo.</small>
              )}
            </div>

            <div className="campo">
              <label htmlFor="molde">Molde</label>
              <select
                id="molde"
                value={dados.molde ?? ''}
                onChange={(e) => atualizar({ molde: e.target.value || null })}
              >
                <option value="">Padrão do pacote</option>
                {moldes.map((molde) => (
                  <option key={molde.slug} value={molde.slug}>
                    {molde.nome} · {molde.nicho}
                  </option>
                ))}
              </select>
              <small>
                {dados.status === 'teste'
                  ? 'O teste pode usar os moldes do pacote escolhido.'
                  : 'Novos moldes entram a cada semana.'}
              </small>
            </div>

            <div className="campo">
              <label htmlFor="splash">Splash de abertura</label>
              <label className="interruptor">
                <input
                  id="splash"
                  type="checkbox"
                  checked={dados.splash !== false}
                  onChange={(e) => atualizar({ splash: e.target.checked })}
                />
                <span>Mostrar abertura curta ao abrir o cardápio</span>
              </label>
              <small>Só no Completo. Aparece uma vez por sessão e dura menos de 1 segundo.</small>
            </div>

            <div className="campo">
              <label htmlFor="status">Status</label>
              <select
                id="status"
                value={dados.status}
                onChange={(e) => atualizar({ status: e.target.value as Status })}
              >
                <option value="dev">Exemplo (interno, noindex)</option>
                <option value="teste">Teste (noindex, com prazo)</option>
                <option value="ativo">Ativo (indexável)</option>
                <option value="inativo">Inativo (cardápio indisponível)</option>
              </select>
            </div>

            {dados.status === 'teste' && (
              <div className="campo">
                <label htmlFor="teste-ate">Fim do teste</label>
                <input
                  id="teste-ate"
                  type="date"
                  value={dados.teste_ate ?? ''}
                  onChange={(e) => atualizar({ teste_ate: e.target.value || null })}
                />
                <small>15 dias + 7 de tolerância. Depois cai na página de manutenção.</small>
              </div>
            )}

            {dados.status !== 'dev' && (
              <div className="campo">
                <label htmlFor="manutencao">Manutenção</label>
                <label className="interruptor">
                  <input
                    id="manutencao"
                    type="checkbox"
                    checked={dados.manutencao}
                    onChange={(e) => atualizar({ manutencao: e.target.checked })}
                  />
                  <span>Mostrar “estamos em manutenção”</span>
                </label>
              </div>
            )}

            <div className="campo">
              <label htmlFor="whatsapp">WhatsApp (só números, com DDI)</label>
              <input
                id="whatsapp"
                value={dados.whatsapp}
                onChange={(e) => atualizar({ whatsapp: e.target.value })}
                placeholder="5511999999999"
                inputMode="numeric"
              />
            </div>

            <div className="campo">
              <label htmlFor="instagram">Instagram (sem @)</label>
              <input
                id="instagram"
                value={dados.instagram ?? ''}
                onChange={(e) => atualizar({ instagram: e.target.value || null })}
                placeholder="pizzariadojoao"
              />
            </div>

            <div className="campo largura-total">
              <label htmlFor="endereco">Endereço</label>
              <input
                id="endereco"
                value={dados.endereco ?? ''}
                onChange={(e) => atualizar({ endereco: e.target.value || null })}
                placeholder="Rua, número, bairro, cidade"
              />
            </div>

            <div className="campo largura-total">
              <label htmlFor="maps">Link do Google Maps</label>
              <input
                id="maps"
                value={dados.maps_url ?? ''}
                onChange={(e) => atualizar({ maps_url: e.target.value || null })}
                placeholder="https://maps.app.goo.gl/…"
              />
            </div>

            <div className="campo">
              <label htmlFor="tempo">Tempo de entrega</label>
              <input
                id="tempo"
                value={dados.tempo ?? ''}
                onChange={(e) => atualizar({ tempo: e.target.value || null })}
                placeholder="35–45 min"
              />
            </div>

            <div className="campo">
              <label htmlFor="taxa-modo">Entrega</label>
              <select
                id="taxa-modo"
                value={dados.taxa_modo}
                onChange={(e) =>
                  atualizar({ taxa_modo: e.target.value as ModoEntrega })
                }
              >
                <option value="desativado">Desativada (combinar no atendimento)</option>
                <option value="fixo">Valor fixo</option>
                <option value="por_km">Variável por km</option>
              </select>
              <small>
                {dados.taxa_modo === 'desativado' &&
                  'O cardápio não calcula a taxa; o atendente combina pelo endereço/CEP.'}
                {dados.taxa_modo === 'fixo' && 'Mesmo valor para todos os pedidos de entrega.'}
                {dados.taxa_modo === 'por_km' &&
                  'Calculada pela distância entre o endereço da loja e o endereço informado no pedido.'}
              </small>
            </div>

            {dados.taxa_modo === 'fixo' && (
              <div className="campo">
                <label htmlFor="taxa">Valor fixo da entrega (R$)</label>
                <input
                  id="taxa"
                  type="number"
                  min="0"
                  step="0.01"
                  value={dados.taxa ?? ''}
                  onChange={(e) => atualizar({ taxa: numero(e.target.value) })}
                />
              </div>
            )}

            {dados.taxa_modo === 'por_km' && (
              <div className="campo">
                <label htmlFor="taxa-km">Valor por km (R$)</label>
                <input
                  id="taxa-km"
                  type="number"
                  min="0"
                  step="0.01"
                  value={dados.taxa_km ?? ''}
                  onChange={(e) => atualizar({ taxa_km: numero(e.target.value) ?? 0 })}
                />
                <small>
                  {dados.endereco?.trim()
                    ? 'O pedido mostra a distância e a taxa calculada. Se o endereço não for localizado, fica “a combinar”.'
                    : 'Preencha o endereço da loja para o cálculo funcionar. Sem ele, o pedido mostra “a combinar”.'}
                </small>
              </div>
            )}

            <div className="campo">
              <label htmlFor="abre">Abre às</label>
              <input
                id="abre"
                type="time"
                value={dados.horario?.abre ?? ''}
                onChange={(e) =>
                  atualizar({
                    horario: {
                      abre: e.target.value,
                      fecha: dados.horario?.fecha ?? '',
                    },
                  })
                }
              />
            </div>

            <div className="campo">
              <label htmlFor="fecha">Fecha às</label>
              <input
                id="fecha"
                type="time"
                value={dados.horario?.fecha ?? ''}
                onChange={(e) =>
                  atualizar({
                    horario: {
                      abre: dados.horario?.abre ?? '',
                      fecha: e.target.value,
                    },
                  })
                }
              />
            </div>

            <div className="campo largura-total">
              <label htmlFor="pagamentos">Formas de pagamento (separadas por vírgula)</label>
              <input
                id="pagamentos"
                value={dados.pagamentos.join(', ')}
                onChange={(e) =>
                  atualizar({
                    pagamentos: e.target.value
                      .split(',')
                      .map((item) => item.trim())
                      .filter(Boolean),
                  })
                }
              />
            </div>
          </div>

          <h2 style={{ fontSize: '1rem', margin: '10px 0 14px' }}>Cores</h2>
          <div className="grade-3">
            {CORES.map(({ chave, rotulo, padrao }) => (
              <div className="campo" key={chave}>
                <label htmlFor={`cor-${chave}`}>{rotulo}</label>
                <div className="cor">
                  <input
                    id={`cor-${chave}`}
                    type="color"
                    value={dados.cores[chave] ?? padrao}
                    onChange={(e) =>
                      atualizar({ cores: { ...dados.cores, [chave]: e.target.value } })
                    }
                  />
                  <input
                    type="text"
                    aria-label={`${rotulo} em hexadecimal`}
                    value={dados.cores[chave] ?? padrao}
                    onChange={(e) =>
                      atualizar({ cores: { ...dados.cores, [chave]: e.target.value } })
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {aba === 'cardapio' && (
        <>
          <div className="cartao">
            <div className="cartao-topo">
              <div>
                <h2>Banners e faixa</h2>
                <p>Blocos estáticos no topo do cardápio. Até 3 banners, sem autoplay.</p>
              </div>
            </div>

            <BannersEditor
              banners={dados.banners}
              faixa={dados.faixa}
              slug={dados.slug}
              onChange={(mudanca) => atualizar(mudanca)}
            />
          </div>

          <div className="cartao">
            <div className="cartao-topo">
              <div>
                <h2>Categorias e itens</h2>
                <p>O cardápio é validado ao salvar. Itens sem preço nem opções não passam.</p>
              </div>
            </div>

            <CardapioEditor
              categorias={dados.categorias}
              slug={dados.slug}
              pacote={dados.pacote}
              onChange={(categorias) => atualizar({ categorias })}
            />
          </div>
        </>
      )}

      {aba === 'financeiro' && (
        <>
          <div className="cartao">
            <div className="cartao-topo">
              <div>
                <h2>Financeiro</h2>
                <p>Atraso aparece só aqui. O cardápio nunca é bloqueado automaticamente.</p>
              </div>
            </div>

            <div className="grade-3">
              <div className="campo">
                <label htmlFor="vencimento">Dia de vencimento</label>
                <input
                  id="vencimento"
                  type="number"
                  min="1"
                  max="31"
                  value={dados.dia_vencimento ?? ''}
                  onChange={(e) => atualizar({ dia_vencimento: numero(e.target.value) })}
                />
              </div>

              <div className="campo">
                <label htmlFor="mensalidade">Mensalidade (R$)</label>
                <input
                  id="mensalidade"
                  type="number"
                  min="0"
                  step="0.01"
                  value={dados.valor_mensal ?? ''}
                  onChange={(e) => atualizar({ valor_mensal: numero(e.target.value) })}
                />
              </div>

              <div className="campo">
                <label htmlFor="pago">Pago até</label>
                <input
                  id="pago"
                  type="date"
                  value={dados.paid_until ?? ''}
                  onChange={(e) => atualizar({ paid_until: e.target.value || null })}
                />
              </div>

              <div className="campo largura-total">
                <label htmlFor="umami">ID do site no Umami (opcional)</label>
                <input
                  id="umami"
                  value={dados.analytics_website_id ?? ''}
                  onChange={(e) => atualizar({ analytics_website_id: e.target.value || null })}
                  placeholder="website-id"
                />
              </div>

              <div className="campo largura-total">
                <label htmlFor="notas">Notas internas</label>
                <textarea
                  id="notas"
                  value={dados.notas ?? ''}
                  onChange={(e) => atualizar({ notas: e.target.value || null })}
                  placeholder="Combinados, histórico de conversa, pendências…"
                />
              </div>
            </div>

            <p className="cliente-slug">
              Última publicação: {publicadoEm ? dataHora(publicadoEm) : 'nunca'}
            </p>
          </div>

          {clienteId && (
            <div className="cartao">
              <div className="cartao-topo">
                <div>
                  <h2>Zona de risco</h2>
                  <p>Excluir remove o cliente do banco. O cardápio sai do site na próxima publicação.</p>
                </div>
                <button
                  className="btn btn-perigo"
                  type="button"
                  onClick={aoExcluir}
                  disabled={excluindo}
                >
                  {excluindo ? 'Excluindo…' : 'Excluir cliente'}
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {modalCliente && (
        <div className="modal-fundo" role="presentation" onClick={() => setModalCliente(false)}>
          <form
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-tornar"
            onClick={(evento) => evento.stopPropagation()}
            onSubmit={(evento) => {
              evento.preventDefault();
              tornarCliente();
            }}
          >
            <h2 id="titulo-tornar">Tornar cliente</h2>
            <p className="cliente-slug">
              {dados.nome}
              {dados.teste_ate
                ? ` · teste até ${new Date(`${dados.teste_ate}T12:00:00`).toLocaleDateString('pt-BR')}`
                : ''}
            </p>

            <div className="grade">
              <div className="campo">
                <label htmlFor="conv-pacote">Pacote final</label>
                <select
                  id="conv-pacote"
                  value={convPacote}
                  onChange={(evento) => {
                    const pacote = evento.target.value as Pacote;
                    setConvPacote(pacote);
                    setConvInstalacao(pacote === 'completo' ? '198' : '147');
                  }}
                >
                  <option value="completo">Completo</option>
                  <option value="simples">Simples</option>
                </select>
              </div>

              <div className="campo">
                <label htmlFor="conv-instalacao">Instalação (R$)</label>
                <input
                  id="conv-instalacao"
                  type="number"
                  min="0"
                  step="0.01"
                  value={convInstalacao}
                  onChange={(evento) => setConvInstalacao(evento.target.value)}
                />
              </div>

              <div className="campo">
                <label htmlFor="conv-mensalidade">Mensalidade (R$)</label>
                <input
                  id="conv-mensalidade"
                  type="number"
                  min="0"
                  step="0.01"
                  value={convMensalidade}
                  onChange={(evento) => setConvMensalidade(evento.target.value)}
                />
              </div>

              <div className="campo">
                <label htmlFor="conv-pago">Pago em</label>
                <input
                  id="conv-pago"
                  type="date"
                  value={convPagoEm}
                  onChange={(evento) => setConvPagoEm(evento.target.value)}
                />
              </div>

              <div className="campo largura-total">
                <small>
                  Total agora: {money(Number(convInstalacao) + Number(convMensalidade))} · próximo
                  vencimento{' '}
                  {new Date(`${somarDias(convPagoEm, 30)}T12:00:00`).toLocaleDateString('pt-BR')}
                </small>
              </div>
            </div>

            <div className="modal-acoes">
              <button
                className="btn btn-fantasma"
                type="button"
                onClick={() => setModalCliente(false)}
                disabled={salvando}
              >
                Cancelar
              </button>
              <button className="btn btn-primario" type="submit" disabled={salvando}>
                {salvando ? 'Ativando…' : 'Ativar cliente'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="rodape-editor">
        <span className="cliente-slug">
          {sujo ? 'Alterações não salvas' : 'Tudo salvo'}
          {clienteId ? ` · id ${clienteId.slice(0, 8)}` : ''}
        </span>
        <div className="acoes">
          <Link className="btn btn-fantasma" to="/clientes">
            Cancelar
          </Link>
          <button className="btn btn-primario" type="button" onClick={salvar} disabled={salvando}>
            {salvando ? 'Salvando…' : 'Salvar alterações'}
          </button>
        </div>
      </div>
    </>
  );
}
