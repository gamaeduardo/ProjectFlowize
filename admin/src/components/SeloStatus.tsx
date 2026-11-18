import type { Status } from '../lib/types';

const rotulos: Record<Status, string> = {
  dev: 'Exemplo',
  teste: 'Teste',
  ativo: 'Ativo',
  inativo: 'Inativo',
};

interface Props {
  status: Status;
  /** Manutenção é um booleano: aparece ao lado do status, sem substituí-lo. */
  manutencao?: boolean;
}

export default function SeloStatus({ status, manutencao = false }: Props) {
  return (
    <span className="selos">
      <span className={`selo selo-${status}`}>{rotulos[status]}</span>
      {manutencao && <span className="selo selo-manutencao">Manutenção</span>}
    </span>
  );
}
