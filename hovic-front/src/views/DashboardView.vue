<template>
  <section class="content">
    <div class="page-header-row">
      <div class="page-heading">
        <span class="breadcrumb">DASHBOARD GERAL</span>
        <h1>Visão Geral da Operação</h1>
        <p>Acompanhe indicadores de produção, orçamentos e status das obras em tempo real.</p>
      </div>

      <div class="header-actions">
        <button class="btn-export" @click="carregarDados">↻ Atualizar Dados</button>
        <router-link to="/prazos" class="btn-primary" style="text-decoration: none;">
          + Novo Pedido
        </router-link>
      </div>
    </div>

    <!-- 3 CARDS DE MÉTRICAS -->
    <div class="kpi-grid">
      <article class="kpi-card">
        <div class="kpi-icon blue">🏢</div>
        <div class="kpi-data">
          <span class="kpi-label">PEDIDOS EM PRODUÇÃO</span>
          <strong class="kpi-value">{{ indicadores.emProducao ?? pedidos.length }}</strong>
          <span class="kpi-sub"><b class="trend-up">Ativos</b> na linha fabril</span>
        </div>
      </article>

      <article class="kpi-card">
        <div class="kpi-icon cyan">🕒</div>
        <div class="kpi-data">
          <span class="kpi-label">ENTREGAS NO PRAZO</span>
          <strong class="kpi-value">{{ indicadores.taxaNoPrazo ?? '92%' }}</strong>
          <span class="kpi-sub"><b class="trend-up">SLA</b> dentro do cronograma</span>
        </div>
      </article>

      <article class="kpi-card">
        <div class="kpi-icon amber">⚠</div>
        <div class="kpi-data">
          <span class="kpi-label">PEDIDOS EM ATRASO</span>
          <strong class="kpi-value">{{ indicadores.atrasados ?? totalAtrasados }}</strong>
          <span class="kpi-sub">Exigem atenção imediata</span>
        </div>
      </article>
    </div>

    <!-- TABELA DE RESUMO OPERACIONAL -->
    <section class="list-panel">
      <div class="panel-heading">
        <h2><span>▤</span> Pedidos & Obras Recentes</h2>
        <small><i></i> {{ pedidos.length }} registros</small>
      </div>

      <div v-if="loading" class="empty-state">Carregando indicadores da operação...</div>

      <div v-else-if="pedidos.length === 0" class="empty-state">
        Nenhum pedido encontrado no momento.
      </div>

      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>CÓDIGO</th>
              <th>CLIENTE / EMPREENDIMENTO</th>
              <th>PROJETO</th>
              <th>PRAZO ENTREGA</th>
              <th>ETAPA ATUAL</th>
              <th>STATUS</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in pedidos.slice(0, 8)" :key="item.id" @click="$router.push('/prazos')">
              <td>{{ item.codigo || `PED-${String(item.id).padStart(4, '0')}` }}</td>
              <td>
                <b>{{ item.clienteNome || item.cliente?.nome || 'Cliente não informado' }}</b>
                <small>{{ item.empreendimento || item.obra || 'Obra Padrão' }}</small>
              </td>
              <td>{{ item.projeto || item.descricao || 'Esquadrias de Alumínio' }}</td>
              <td>{{ formatarData(item.prazoEntrega || item.dataEntrega) }}</td>
              <td>{{ item.etapaFabril || item.etapa || 'Corte CNC' }}</td>
              <td>
                <em :class="statusClass(item.status)">{{ item.status || 'Em produção' }}</em>
              </td>
              <td class="arrow">›</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="panel-footer">
        <span class="footer-alert">
          <i class="dot-green"></i> Conectado à API S.A. Esquadrias
        </span>
        <router-link to="/prazos" class="footer-link">Gerenciar todos os pedidos →</router-link>
      </div>
    </section>

    <footer class="page-bottom-bar">
      <div class="bottom-left">
        <span><b class="trend-up">↑</b> Operação integrada: Comercial · Fábrica · Campo</span>
      </div>
      <div class="bottom-right">
        <span class="sync-status"><i class="dot-green"></i> Sistema Online</span>
        <small>v2.4.8 · Vue 3 SPA</small>
      </div>
    </footer>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import api from '../services/api';

const pedidos = ref([]);
const indicadores = ref({});
const loading = ref(false);

const totalAtrasados = computed(() =>
  pedidos.value.filter((p) => (p.status || '').toLowerCase().includes('atras')).length
);

function formatarData(dataStr) {
  if (!dataStr) return '--/--/----';
  const d = new Date(dataStr);
  return isNaN(d.getTime()) ? dataStr : d.toLocaleDateString('pt-BR');
}

function statusClass(status) {
  const s = (status || '').toLowerCase();
  if (s.includes('conclu') || s.includes('entregue') || s.includes('aprov')) return 'done';
  if (s.includes('atras') || s.includes('reprov')) return 'late';
  return '';
}

async function carregarDados() {
  loading.value = true;
  try {
    const [resPedidos, resInd] = await Promise.allSettled([
      api.get('/PedidoProducao'),
      api.get('/PedidoProducao/indicadores')
    ]);

    if (resPedidos.status === 'fulfilled') {
      pedidos.value = Array.isArray(resPedidos.value.data) ? resPedidos.value.data : [];
    }
    if (resInd.status === 'fulfilled' && resInd.value.data) {
      indicadores.value = resInd.value.data;
    }
  } finally {
    loading.value = false;
  } 
}

onMounted(carregarDados);
</script>