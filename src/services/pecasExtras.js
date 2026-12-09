// Informações complementares das peças (medidas, material e cor do vidro).
// Os campos são enviados à API junto com a peça. Como o backend atual só conhece
// descrição/quantidade, uma cópia local (por navegador) mantém os dados visíveis
// até que a API passe a devolvê-los.
const CHAVE = 'hovic_pecas_extras';

export const MATERIAIS = ['Alumínio', 'Vidro', 'PVC', 'Aço', 'Madeira', 'Outro'];
export const CORES_VIDRO = ['Incolor', 'Fumê', 'Verde', 'Bronze', 'Azul', 'Espelhado', 'Laminado', 'Temperado'];

function ler() {
  try { return JSON.parse(localStorage.getItem(CHAVE) || '{}'); } catch { return {}; }
}

function gravar(dados) {
  try { localStorage.setItem(CHAVE, JSON.stringify(dados)); } catch { /* armazenamento indisponível */ }
}

export function salvarExtras(id, extras) {
  if (id === undefined || id === null) return;
  const dados = ler();
  dados[id] = {
    altura: extras.altura ?? null,
    largura: extras.largura ?? null,
    material: extras.material || '',
    cor: extras.material === 'Vidro' ? (extras.cor || '') : ''
  };
  gravar(dados);
}

// Completa a peça vinda da API com o que estiver guardado localmente.
export function mesclarPeca(peca) {
  const local = ler()[peca.id] || {};
  const material = peca.material ?? local.material ?? '';
  return {
    ...peca,
    altura: peca.altura ?? local.altura ?? null,
    largura: peca.largura ?? local.largura ?? null,
    material,
    cor: material === 'Vidro' ? (peca.cor ?? local.cor ?? '') : ''
  };
}

export function formatarMedidas(peca) {
  const a = Number(peca.altura);
  const l = Number(peca.largura);
  if (!a || !l) return '—';
  const fmt = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  return `${fmt(l)} × ${fmt(a)} cm`;
}

export function descricaoMaterial(peca) {
  if (!peca.material) return '—';
  return peca.material === 'Vidro' && peca.cor ? `Vidro · ${peca.cor}` : peca.material;
}
