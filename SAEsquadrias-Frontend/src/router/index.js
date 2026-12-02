import { createRouter, createWebHistory } from 'vue-router';
import LoginView from '../views/LoginView.vue';
import AppLayout from '../layouts/AppLayout.vue';
import DashboardView from '../views/DashboardView.vue';
import PrazosView from '../views/PrazosView.vue';
import InstalacoesView from '../views/InstalacoesView.vue';
import ClientesView from '../views/ClientesView.vue';
import FuncionariosView from '../views/FuncionariosView.vue';
import PecasView from '../views/PecasView.vue';
import RelatoriosOcorrenciasView from '../views/RelatoriosOcorrenciasView.vue';
import OrcamentosTecnicosView from '../views/OrcamentosTecnicosView.vue';
import AcessoNegadoView from '../views/AcessoNegadoView.vue';
import { obterUsuarioAtual, possuiAcesso } from '../services/permissoes';

const routes = [
  { path: '/login', name: 'Login', component: LoginView, meta: { public: true } },
  {
    path: '/',
    component: AppLayout,
    redirect: '/dashboard',
    children: [
      { path: 'dashboard', name: 'Dashboard', component: DashboardView, meta: { tela: 'dashboard' } },
      { path: 'pecas', name: 'Pecas', component: PecasView, meta: { tela: 'pecas' } },
      { path: 'orcamentos', name: 'Orcamentos', component: OrcamentosTecnicosView, meta: { tela: 'orcamentos' } },
      { path: 'prazos', name: 'Prazos', component: PrazosView, meta: { tela: 'prazos' } },
      { path: 'instalacoes', name: 'Instalacoes', component: InstalacoesView, meta: { tela: 'instalacoes' } },
      { path: 'clientes', name: 'Clientes', component: ClientesView, meta: { tela: 'clientes' } },
      { path: 'funcionarios', name: 'Funcionarios', component: FuncionariosView, meta: { tela: 'funcionarios' } },
      { path: 'relatorios-ocorrencias', name: 'RelatoriosOcorrencias', component: RelatoriosOcorrenciasView, meta: { tela: 'relatoriosOcorrencias' } },
      { path: 'acesso-negado', name: 'AcessoNegado', component: AcessoNegadoView }
    ]
  },
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' }
];

const router = createRouter({ history: createWebHistory(), routes });

router.beforeEach((to) => {
  const token = localStorage.getItem('hovic_token');

  if (!to.meta.public && !token) return { name: 'Login' };
  if (to.name === 'Login' && token) return { name: 'Dashboard' };

  const tela = to.meta.tela;
  if (tela) {
    const usuario = obterUsuarioAtual();
    if (!possuiAcesso(tela, usuario)) return { name: 'AcessoNegado' };
  }

  return true;
});

export default router;
