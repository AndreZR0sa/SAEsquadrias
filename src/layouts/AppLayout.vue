<template>
  <div class="app">
    <aside class="sidebar">
      <router-link to="/dashboard" class="brand">
        <span class="brand-icon">▤</span>
        <span>
          <b>S.A. ESQUADRIAS</b>
          <small>ALUMÍNIO & GLAZING</small>
        </span>
      </router-link>

      <div class="nav-caption">OPERAÇÕES ESTRUTURAIS</div>

      <nav>
        <router-link
          v-for="item in menuPermitido"
          :key="item.path"
          :to="item.path"
          class="nav-link"
        >
          <i>{{ item.icone }}</i> {{ item.titulo }}
        </router-link>
      </nav>

      <div class="sidebar-user">
        <span class="avatar">{{ userInitials }}</span>
        <div class="user-info">
          <b>{{ currentUser.nome || 'Usuário S.A.' }}</b>
          <small>{{ resumoCargoEquipe }}</small>
        </div>
        <button class="logout-btn" title="Sair do sistema" @click="handleLogout">
          →
        </button>
      </div>
    </aside>

    <main class="main">
      <header class="topbar">
        <span class="topbar-title">SISTEMA INTEGRADO DE ENGENHARIA & PRODUÇÃO</span>

        <div class="top-actions">
          <NotificacoesDropdown />
          <button
            class="theme-toggle"
            type="button"
            :title="tema === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'"
            :aria-label="tema === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'"
            @click="alternarTema"
          >
            <span aria-hidden="true">{{ tema === 'dark' ? '☀' : '☾' }}</span>
            <span>{{ tema === 'dark' ? 'Claro' : 'Escuro' }}</span>
          </button>
          <span class="top-user-role">{{ perfilExibicao }}</span>
          <span class="avatar">{{ userInitials }}</span>
        </div>
      </header>

      <router-view />
    </main>

    <button class="manual-float-button" type="button" title="Manual do usuário" aria-label="Abrir manual do usuário" @click="manualAberto = true">?</button>
    <ManualUsuario :aberto="manualAberto" @fechar="manualAberto = false" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { obterUsuarioAtual, possuiAcesso } from '../services/permissoes';
import NotificacoesDropdown from '../components/NotificacoesDropdown.vue';
import ManualUsuario from '../components/ManualUsuario.vue';

const router = useRouter();
const tema = ref(localStorage.getItem('hovic_theme') === 'light' ? 'light' : 'dark');
const manualAberto = ref(false);

function aplicarTema() {
  document.documentElement.setAttribute('data-theme', tema.value);
  localStorage.setItem('hovic_theme', tema.value);
}

let temporizadorTema;
function alternarTema() {
  // A classe habilita a transição apenas durante a troca, sem afetar o uso normal.
  const raiz = document.documentElement;
  raiz.classList.add('theme-transition');
  tema.value = tema.value === 'dark' ? 'light' : 'dark';
  aplicarTema();
  clearTimeout(temporizadorTema);
  temporizadorTema = setTimeout(() => raiz.classList.remove('theme-transition'), 500);
}

onMounted(aplicarTema);

const currentUser = computed(obterUsuarioAtual);

const menu = [
  { path: '/dashboard', tela: 'dashboard', titulo: 'Dashboard Geral', icone: '📊' },
  { path: '/pecas', tela: 'pecas', titulo: 'Peças da Obra', icone: '📦' },
  { path: '/orcamentos', tela: 'orcamentos', titulo: 'Orçamentos Técnicos', icone: '📐' },
  { path: '/prazos', tela: 'prazos', titulo: 'Controle de Prazos & Fábrica', icone: '⚙️' },
  { path: '/instalacoes', tela: 'instalacoes', titulo: 'Instalações & Campo', icone: '📍' },
  { path: '/clientes', tela: 'clientes', titulo: 'Clientes', icone: '👥' },
  { path: '/funcionarios', tela: 'funcionarios', titulo: 'Funcionários', icone: '🪪' },
  { path: '/relatorios-ocorrencias', tela: 'relatoriosOcorrencias', titulo: 'Relatórios e Ocorrências', icone: '📝' }
];

const menuPermitido = computed(() =>
  menu.filter((item) => possuiAcesso(item.tela, currentUser.value))
);

const perfilExibicao = computed(() => {
  if (String(currentUser.value.perfil || '').trim().toLowerCase() === 'admin') {
    return 'Admin';
  }
  return currentUser.value.cargo || 'Acesso básico';
});

const resumoCargoEquipe = computed(() => {
  const cargo = perfilExibicao.value;
  if (cargo === 'Admin') return 'Acesso total';
  return currentUser.value.equipe ? `${cargo} · ${currentUser.value.equipe}` : cargo;
});

const userInitials = computed(() => {
  const nome = currentUser.value.nome || 'SA';
  return nome
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');
});

function handleLogout() {
  localStorage.removeItem('hovic_token');
  localStorage.removeItem('hovic_user');
  router.push('/login');
}
</script>

<style scoped>
.top-user-role {
  color: #59ced8;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: .3px;
}

.theme-toggle {
  min-height: 38px;
  padding: 0 11px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: 1px solid var(--border);
  border-radius: 9px;
  background: var(--surface-strong);
  color: var(--text);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: background .18s ease, border-color .18s ease;
}
.theme-toggle:hover { border-color: var(--cyan); }
.theme-toggle span:first-child { color: var(--cyan); font-size: 17px; line-height: 1; }
.manual-float-button {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 1050;
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: var(--active);
  color: #fff;
  font-size: 23px;
  font-weight: 800;
  box-shadow: 0 8px 24px rgba(13,111,232,.32);
  cursor: pointer;
  transition: transform .18s ease, filter .18s ease;
}
.manual-float-button:hover { transform: translateY(-2px); filter: brightness(1.1); }

@media (max-width: 680px) {
  .topbar-title { max-width: 42%; line-height: 1.3; font-size: 9px; }
  .top-actions { gap: 8px; }
  .top-user-role { display: none; }
  .theme-toggle { min-height: 34px; padding: 0 8px; }
  .theme-toggle span:last-child { display: none; }
  .manual-float-button { right: 14px; bottom: 14px; width: 44px; height: 44px; }
}
</style>
