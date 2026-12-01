import { useState, type ChangeEvent } from 'react';
import { enviarFoto } from '../lib/db';
import type { Banner } from '../lib/schema';

interface Props {
  banners: Banner[];
  faixa: string | null;
  slug: string;
  onChange: (mudanca: { banners?: Banner[]; faixa?: string | null }) => void;
}

function copiar(banners: Banner[]): Banner[] {
  return structuredClone(banners);
}

export default function BannersEditor({ banners, faixa, slug, onChange }: Props) {
  const [enviando, setEnviando] = useState<number | null>(null);
  const [erro, setErro] = useState('');

  function alterar(indice: number, mudanca: Partial<Banner>) {
    const proximos = copiar(banners);
    proximos[indice] = { ...proximos[indice], ...mudanca };
    onChange({ banners: proximos });
  }

  async function subirFoto(indice: number, evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = '';
    if (!arquivo) return;

    setErro('');
    setEnviando(indice);
    try {
      const url = await enviarFoto(arquivo, slug);
      alterar(indice, { foto: url });
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setEnviando(null);
    }
  }

  return (
    <div>
      {erro && <div className="aviso aviso-erro">{erro}</div>}

      <div className="campo largura-total">
        <label htmlFor="faixa">Faixa promocional</label>
        <input
          id="faixa"
          value={faixa ?? ''}
          onChange={(e) => onChange({ faixa: e.target.value || null })}
          placeholder="Ex.: Frete grátis acima de R$ 60"
        />
        <small>Uma linha em bloco no topo do cardápio. Deixe vazio para esconder.</small>
      </div>

      {banners.map((banner, indice) => (
        <article className="item" key={indice} style={{ marginTop: 12 }}>
          <div className="item-topo">
            <strong>Banner {indice + 1}</strong>
            <div className="mini-acoes">
              <button
                type="button"
                title="Remover banner"
                onClick={() => onChange({ banners: banners.filter((_, i) => i !== indice) })}
              >
                ×
              </button>
            </div>
          </div>

          <div className="grade">
            <div className="campo">
              <label htmlFor={`banner-${indice}-titulo`}>Título</label>
              <input
                id={`banner-${indice}-titulo`}
                value={banner.titulo}
                onChange={(e) => alterar(indice, { titulo: e.target.value })}
                placeholder="Ex.: Combo da casa"
              />
            </div>

            <div className="campo">
              <label htmlFor={`banner-${indice}-texto`}>Texto</label>
              <input
                id={`banner-${indice}-texto`}
                value={banner.texto ?? ''}
                onChange={(e) => alterar(indice, { texto: e.target.value || undefined })}
                placeholder="Ex.: Hambúrguer, fritas e bebida"
              />
            </div>

            <div className="campo largura-total">
              <label htmlFor={`banner-${indice}-foto`}>Foto</label>
              <div className="foto-campo">
                {banner.foto ? (
                  <img className="foto-previa" src={banner.foto} alt="" />
                ) : (
                  <span className="foto-previa" aria-hidden="true" />
                )}
                <input
                  id={`banner-${indice}-foto`}
                  type="text"
                  value={banner.foto ?? ''}
                  placeholder="https://…"
                  onChange={(e) => alterar(indice, { foto: e.target.value || undefined })}
                />
                <label className="btn btn-contorno btn-pequeno upload">
                  {enviando === indice ? 'Enviando…' : 'Enviar'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => subirFoto(indice, e)}
                    disabled={enviando === indice}
                  />
                </label>
              </div>
            </div>

            <div className="campo largura-total">
              <label htmlFor={`banner-${indice}-link`}>Link (opcional)</label>
              <input
                id={`banner-${indice}-link`}
                value={banner.link ?? ''}
                onChange={(e) => alterar(indice, { link: e.target.value || undefined })}
                placeholder="https://… ou #c0"
              />
            </div>
          </div>
        </article>
      ))}

      <button
        className="btn btn-contorno btn-pequeno"
        type="button"
        disabled={banners.length >= 3}
        onClick={() => onChange({ banners: [...banners, { titulo: '' }] })}
        style={{ marginTop: 12 }}
      >
        + banner {banners.length >= 3 ? '(máximo 3)' : ''}
      </button>
      <small style={{ display: 'block', marginTop: 8 }}>
        Banners são estáticos, sem autoplay. Aparecem só no pacote Completo.
      </small>
    </div>
  );
}
