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
        <router-link to="/dashboard" class="nav-link">
          <i>📊</i> Dashboard Geral
        </router-link>
        <router-link to="/orcamentos" class="nav-link">
          <i>📑</i> Orçamentos Técnicos
        </router-link>
        <router-link to="/prazos" class="nav-link">
          <i>⚙️</i> Controle de Prazos & Fábrica
        </router-link>
        <router-link to="/instalacoes" class="nav-link">
          <i>📍</i> Instalações & Campo
        </router-link>
        <router-link to="/clientes" class="nav-link">
          <i>👥</i> Clientes
        </router-link>
        <router-link to="/funcionarios" class="nav-link">
          <i>🪪</i> Funcionários
        </router-link>
      </nav>

      <div class="sidebar-user">
        <span class="avatar">{{ userInitials }}</span>
        <div class="user-info">
          <b>{{ currentUser.nome || 'Usuário S.A.' }}</b>
          <small>{{ currentUser.cargo || 'Operações' }}</small>
        </div>
        <button class="logout-btn" title="Sair do sistema" @click="handleLogout">
          →
        </button>
      </div>
    </aside>

    <main class="main">
      <header class="topbar">
        <span>SISTEMA INTEGRADO DE ENGENHARIA & PRODUÇÃO</span>

        <div class="top-actions">
          <button class="notif-btn" aria-label="Notificações" title="Notificações">
            🔔<span class="notif-dot"></span>
          </button>
          <span class="avatar">{{ userInitials }}</span>
        </div>
      </header>

      <router-view />
    </main>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();

const currentUser = computed(() => {
  try {
    return JSON.parse(localStorage.getItem('hovic_user')) || {};
  } catch {
    return {};
  }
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