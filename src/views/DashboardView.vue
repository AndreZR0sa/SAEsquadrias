<template>
  <section class="content">
    <div class="page-header-row">
      <div class="page-heading">
        <span class="breadcrumb">DASHBOARD GERAL</span>
        <h1>Visão Geral da Operação</h1>
        <p>Acompanhe obras, instalações e atividades registradas na API.</p>
      </div>
      <div class="header-actions">
        <button class="btn-export" @click="carregarDados">↻ Atualizar Dados</button>
        <router-link v-if="podeGerenciarObras" to="/prazos" class="btn-primary" style="text-decoration: none;">+ Nova Obra</router-link>
      </div>
    </div>

    <div class="kpi-grid">
      <article class="kpi-card"><div class="kpi-icon blue">🏢</div><div class="kpi-data"><span class="kpi-label">OBRAS EM PRODUÇÃO</span><strong class="kpi-value">{{ obrasEmProducao }}</strong><span class="kpi-sub">Obras com produção iniciada</span></div></article>
      <article class="kpi-card"><div class="kpi-icon cyan">🕒</div><div class="kpi-data"><span class="kpi-label">INSTALAÇÕES AGENDADAS</span><strong class="kpi-value">{{ instalacoesAgendadas }}</strong><span class="kpi-sub">Serviços aguardando execução</span></div></article>
      <article class="kpi-card"><div class="kpi-icon amber">⚠</div><div class="kpi-data"><span class="kpi-label">INSTALAÇÕES ATRASADAS</span><strong class="kpi-value">{{ instalacoesAtrasadas }}</strong><span class="kpi-sub">Precisam de acompanhamento</span></div></article>
    </div>

    <section class="list-panel">
      <div class="panel-heading"><h2><span>▤</span> Obras Recentes</h2><small><i></i> {{ obras.length }} registros</small></div>
      <div v-if="loading" class="empty-state">Carregando dados da operação...</div>
      <div v-else-if="erro" class="empty-state">{{ erro }}</div>
      <div v-else-if="obras.length === 0" class="empty-state">Nenhuma obra encontrada no momento.</div>
      <div v-else class="table-wrap">
        <table>
          <thead><tr><th>OBRA</th><th>CLIENTE</th><th>VENDEDOR</th><th>PREVISÃO DE CONCLUSÃO</th><th>PEÇAS</th><th>STATUS</th></tr></thead>
          <tbody>
            <tr v-for="obra in obrasRecentes" :key="obra.id" :class="{ 'row-clickable': podeGerenciarObras }" @click="abrirObra(obra)">
              <td><b>{{ obra.nome }}</b><small>{{ obra.regiao }} · {{ obra.endereco }}</small></td>
              <td>{{ obra.nomeCliente }}</td>
              <td>{{ obra.nomeVendedor }}</td>
              <td>{{ formatarData(obra.previsaoConclusao) }}</td>
              <td>{{ obra.quantidadePecas }}</td>
              <td><em :class="statusClass(obra.status)">{{ statusLabel(obra.status) }}</em></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="panel-footer"><span class="footer-alert"><i class="dot-green"></i> Conectado à API HOVICEsquadrias</span><router-link v-if="podeGerenciarObras" to="/prazos" class="footer-link">Gerenciar obras →</router-link></div>
    </section>

    <footer class="page-bottom-bar">
      <div class="bottom-left"><span><b class="trend-up">↑</b> Operação integrada: Comercial · Fábrica · Campo</span></div>
      <div class="bottom-right"><span class="sync-status"><i class="dot-green"></i> Dados da API</span><small>Vue 3 SPA</small></div>
    </footer>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import api, { mensagemErro } from '../services/api';
import { obterUsuarioAtual, possuiAcesso } from '../services/permissoes';

const router = useRouter();
const obras = ref([]);
const instalacoes = ref([]);
const loading = ref(false);
const erro = ref('');
const usuario = obterUsuarioAtual();
const podeGerenciarObras = possuiAcesso('prazos', usuario);
const obrasRecentes = computed(() => [...obras.value].sort((a, b) => new Date(b.dataCadastro) - new Date(a.dataCadastro)).slice(0, 8));
const obrasEmProducao = computed(() => obras.value.filter((o) => o.status === 'EmProducao').length);
const instalacoesAgendadas = computed(() => instalacoes.value.filter((i) => i.status === 'Agendada').length);
const instalacoesAtrasadas = computed(() => instalacoes.value.filter((i) => {
  const data = String(i.dataInstalacao || '').slice(0, 10);
  return data && data < hojeLocal() && !['Concluida', 'Cancelada'].includes(i.status);
}).length);

function hojeLocal() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const dia = String(hoje.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}
function formatarData(data) {
  if (!data) return '—';
  const d = new Date(data);
  return Number.isNaN(d.getTime()) ? data : d.toLocaleDateString('pt-BR');
}
function abrirObra() {
  if (podeGerenciarObras) router.push('/prazos');
}
function statusLabel(status) {
  return ({ Pendente: 'Pendente', EmProducao: 'Em produção', Concluida: 'Concluída', Cancelada: 'Cancelada' })[status] || status || '—';
}
function statusClass(status) {
  if (status === 'Concluida') return 'done';
  if (status === 'Cancelada') return 'late';
  return '';
}
async function carregarDados() {
  loading.value = true;
  erro.value = '';
  try {
    const [obrasRes, instalacoesRes] = await Promise.all([api.get('/Obra'), api.get('/Instalacao')]);
    obras.value = Array.isArray(obrasRes.data) ? obrasRes.data : [];
    instalacoes.value = Array.isArray(instalacoesRes.data) ? instalacoesRes.data : [];
  } catch (error) {
    erro.value = mensagemErro(error, 'Não foi possível carregar o dashboard.');
  } finally {
    loading.value = false;
  }
}
onMounted(carregarDados);
</script>

