// Utilitários de data usados em todo o sistema.
// Regra: nada pode ser criado/agendado em datas passadas nem em datas absurdas.
const ANOS_MAXIMOS_NO_FUTURO = 10;

function formatarISO(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export function hojeISO() {
  return formatarISO(new Date());
}

export function dataMaximaISO(anos = ANOS_MAXIMOS_NO_FUTURO) {
  const limite = new Date();
  limite.setFullYear(limite.getFullYear() + anos);
  return formatarISO(limite);
}

export function horaAtualHHMM() {
  const agora = new Date();
  return `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`;
}

export function formatarDataBR(iso) {
  const partes = String(iso || '').slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : '—';
}

function dataExiste(iso) {
  const partes = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!partes) return false;
  const [, ano, mes, dia] = partes.map(Number);
  const d = new Date(ano, mes - 1, dia);
  return d.getFullYear() === ano && d.getMonth() === mes - 1 && d.getDate() === dia;
}

// Retorna '' quando a data é válida; caso contrário, a mensagem de erro.
export function validarDataNaoPassada(iso, rotulo = 'A data', minimo = hojeISO()) {
  if (!iso) return `${rotulo} é obrigatória.`;
  if (!dataExiste(iso)) return `${rotulo} não é uma data válida.`;
  if (iso < minimo) {
    return minimo === hojeISO()
      ? `${rotulo} não pode ser anterior a hoje (${formatarDataBR(minimo)}).`
      : `${rotulo} não pode ser anterior a ${formatarDataBR(minimo)}.`;
  }
  if (iso > dataMaximaISO()) return `${rotulo} está distante demais no futuro (máximo ${formatarDataBR(dataMaximaISO())}).`;
  return '';
}
