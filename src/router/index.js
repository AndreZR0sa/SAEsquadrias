import { createRouter, createWebHistory } from 'vue-router';
import LoginView from '../views/LoginView.vue';
import AppLayout from '../layouts/AppLayout.vue';
import DashboardView from '../views/DashboardView.vue';
import PrazosView from '../views/PrazosView.vue';
import InstalacoesView from '../views/InstalacoesView.vue';
import ClientesView from '../views/ClientesView.vue';
import FuncionariosView from '../views/FuncionariosView.vue';
import PecasView from '../views/PecasView.vue';

const routes = [
  { path: '/login', name: 'Login', component: LoginView, meta: { public: true } },
  {
    path: '/',
    component: AppLayout,
    redirect: '/dashboard',
    children: [
      { path: 'dashboard', name: 'Dashboard', component: DashboardView },
      { path: 'pecas', name: 'Pecas', component: PecasView },
      { path: 'orcamentos', redirect: '/pecas' },
      { path: 'prazos', name: 'Prazos', component: PrazosView },
      { path: 'instalacoes', name: 'Instalacoes', component: InstalacoesView },
      { path: 'clientes', name: 'Clientes', component: ClientesView },
      { path: 'funcionarios', name: 'Funcionarios', component: FuncionariosView }
    ]
  },
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' }
];

const router = createRouter({ history: createWebHistory(), routes });

router.beforeEach((to) => {
  const token = localStorage.getItem('hovic_token');
  if (!to.meta.public && !token) return { name: 'Login' };
  if (to.name === 'Login' && token) return { name: 'Dashboard' };
  return true;
});

export default router;
