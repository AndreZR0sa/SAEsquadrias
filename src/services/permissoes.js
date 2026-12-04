export const PERMISSOES_TELAS = {
  dashboard: ['Montante', 'Administrativo', 'Vendedor'],
  pecas: ['Montante', 'Administrativo'],
  prazos: ['Montante', 'Administrativo', 'Vendedor'],
  instalacoes: ['Montante', 'Administrativo'],
  clientes: ['Administrativo', 'Vendedor'],
  funcionarios: ['Administrativo'],
  relatoriosOcorrencias: ['Administrativo'],
  orcamentos: ['Administrativo', 'Vendedor']
};

export function normalizarCargo(cargo) {
  return String(cargo || '').trim().toLocaleLowerCase('pt-BR');
}

export function ehAdmin(usuario) {
  return normalizarCargo(usuario?.perfil || usuario?.role) === 'admin';
}

export function possuiAcesso(tela, usuarioOuCargo) {
  // Aceita o objeto de usuário atual. A string é mantida por compatibilidade
  // com chamadas antigas que enviavam somente o cargo.
  const usuario = typeof usuarioOuCargo === 'string'
    ? { cargo: usuarioOuCargo }
    : (usuarioOuCargo || {});

  // Admin é uma role independente de Cargo e de FuncionarioId.
  if (ehAdmin(usuario)) return true;

  const permitidos = PERMISSOES_TELAS[tela] || [];
  const perfil = normalizarCargo(usuario.perfil);
  const perfisOperacionais = ['montante', 'administrativo', 'vendedor'];
  const cargo = normalizarCargo(
    usuario.cargo || (perfisOperacionais.includes(perfil) ? perfil : '')
  );

  // Conta sem perfil operacional pode autenticar e consultar o Dashboard,
  // mas não recebe acesso às demais telas.
  if (tela === 'dashboard' && !cargo) return true;

  return permitidos.some((permitido) => normalizarCargo(permitido) === cargo);
}

export function obterUsuarioAtual() {
  try {
    return JSON.parse(localStorage.getItem('hovic_user') || '{}');
  } catch {
    return {};
  }
}
