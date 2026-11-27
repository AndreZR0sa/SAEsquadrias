import { createRouter, createWebHistory } from 'vue-router';
import LoginView from '../views/LoginView.vue';
import AppLayout from '../layouts/AppLayout.vue';
import DashboardView from '../views/DashboardView.vue';
import OrcamentosView from '../views/OrcamentosView.vue';
import PrazosView from '../views/PrazosView.vue';
import InstalacoesView from '../views/InstalacoesView.vue';
import ClientesView from '../views/ClientesView.vue';
import FuncionariosView from '../views/FuncionariosView.vue';

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: LoginView,
    meta: { public: true }
  },
  {
    path: '/',
    component: AppLayout,
    redirect: '/dashboard',
    children: [
      { path: 'dashboard', name: 'Dashboard', component: DashboardView },
      { path: 'orcamentos', name: 'Orcamentos', component: OrcamentosView },
      { path: 'prazos', name: 'Prazos', component: PrazosView },
      { path: 'instalacoes', name: 'Instalacoes', component: InstalacoesView },
      { path: 'clientes', name: 'Clientes', component: ClientesView },
      { path: 'funcionarios', name: 'Funcionarios', component: FuncionariosView }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/dashboard'
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

// Guarda de rota: bloqueia acesso às telas internas sem token JWT
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('hovic_token');
  if (!to.meta.public && !token) {
    next({ name: 'Login' });
  } else if (to.name === 'Login' && token) {
    next({ name: 'Dashboard' });
  } else {
    next();
  }
});

export default router;