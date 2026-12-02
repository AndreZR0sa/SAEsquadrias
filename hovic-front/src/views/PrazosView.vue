<template>
  <section class="content">
    <div class="page-header-row">
      <div class="page-heading">
        <span class="breadcrumb">CONTROLE DE PRAZOS & FÁBRICA</span>
        <h1>Controle de Prazos & Fábrica</h1>
        <p>Acompanhe a produção, os prazos de entrega e os pedidos em andamento.</p>
      </div>

      <div class="header-actions">
        <button class="btn-export" @click="carregarPedidos">↻ Sincronizar PCP</button>
        <button class="btn-primary" @click="abrirModal">+ Novo Pedido</button>
      </div>
    </div>

    <div class="kpi-grid">
      <article class="kpi-card">
        <div class="kpi-icon blue">🏢</div>
        <div class="kpi-data">
          <span class="kpi-label">PEDIDOS EM PRODUÇÃO</span>
          <strong class="kpi-value">{{ pedidos.length }}</strong>
          <span class="kpi-sub"><b class="trend-up">Total</b> ordens cadastradas</span>
        </div>
      </article>

      <article class="kpi-card">
        <div class="kpi-icon cyan">🕒</div>
        <div class="kpi-data">
          <span class="kpi-label">CONCLUÍDOS / NO PRAZO</span>
          <strong class="kpi-value">{{ totalNoPrazo }}</strong>
          <span class="kpi-sub"><b class="trend-up">Dentro</b> do prazo fabril</span>
        </div>
      </article>

      <article class="kpi-card">
        <div class="kpi-icon amber">⚠</div>
        <div class="kpi-data">
          <span class="kpi-label">PEDIDOS EM ATRASO</span>
          <strong class="kpi-value">{{ totalAtrasados }}</strong>
          <span class="kpi-sub">Requerem priorização</span>
        </div>
      </article>
    </div>

    <section class="list-panel">
      <div class="panel-heading">
        <h2><span>▤</span> Ordens de Produção & Prazos</h2>
        <small><i></i> {{ pedidosFiltrados.length }} pedidos</small>
      </div>

      <div class="filter-bar">
        <div class="search-box">
          <span>🔍</span>
          <input v-model="busca" type="text" placeholder="Buscar por código, cliente ou projeto..." />
        </div>
        <select v-model="filtroStatus" class="filter-select">
          <option value="">Todos os status</option>
          <option value="No prazo">No prazo</option>
          <option value="Em produção">Em produção</option>
          <option value="Concluído">Concluído</option>
          <option value="Atrasado">Atrasado</option>
        </select>
      </div>

      <div v-if="loading" class="empty-state">Carregando ordens de produção...</div>

      <div v-else-if="pedidosFiltrados.length === 0" class="empty-state">
        Nenhuma ordem de produção encontrada.
      </div>

      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nº PEDIDO</th>
              <th>CLIENTE / EMPREENDIMENTO</th>
              <th>PROJETO</th>
              <th>PRAZO DE ENTREGA</th>
              <th>ETAPA FABRIL</th>
              <th>STATUS</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="pedido in pedidosFiltrados" :key="pedido.id">
              <td>{{ pedido.codigo || `PED-${String(pedido.id).padStart(4, '0')}` }}</td>
              <td>
                <b>{{ pedido.clienteNome || pedido.cliente?.nome || 'Cliente' }}</b>
                <small>{{ pedido.empreendimento || 'Obra Residencial/Comercial' }}</small>
              </td>
              <td>{{ pedido.projeto || pedido.descricao }}</td>
              <td>{{ formatarData(pedido.prazoEntrega) }}</td>
              <td>{{ pedido.etapaFabril || 'Corte CNC' }}</td>
              <td>
                <em :class="statusClass(pedido.status)">{{ pedido.status || 'No prazo' }}</em>
              </td>
              <td class="arrow">›</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="panel-footer">
        <span class="footer-alert">
          <i class="dot-amber"></i> {{ totalAtrasados }} pedido(s) requerem atenção aos prazos
        </span>
        <span class="footer-link">PCP integrado</span>
      </div>
    </section>

    <!-- MODAL NOVO PEDIDO -->
    <div v-if="modalAberto" class="modal-backdrop" @click.self="modalAberto = false">
      <div class="modal-card">
        <div class="modal-header">
          <h3>Nova Ordem de Produção</h3>
          <button class="modal-close" @click="modalAberto = false">✕</button>
        </div>

        <form class="form-grid" @submit.prevent="salvarPedido">
          <div class="form-field">
            <label>Cliente</label>
            <select v-model="novoPedido.clienteId" required>
              <option value="" disabled>Selecione um cliente...</option>
              <option v-for="c in clientes" :key="c.id" :value="c.id">
                {{ c.nome }}
              </option>
            </select>
          </div>

          <div class="form-field">
            <label>Empreendimento / Obra</label>
            <input v-model="novoPedido.empreendimento" type="text" placeholder="Ex: Ed. Mirante Sul" required />
          </div>

          <div class="form-field">
            <label>Projeto / Especificação</label>
            <input v-model="novoPedido.projeto" type="text" placeholder="Ex: Linha Suprema / Glazing" required />
          </div>

          <div class="form-field">
            <label>Prazo de Entrega</label>
            <input v-model="novoPedido.prazoEntrega" type="date" required />
          </div>

          <div class="form-field">
            <label>Etapa Fabril Inicial</label>
            <select v-model="novoPedido.etapaFabril">
              <option value="Corte CNC">Corte CNC</option>
              <option value="Usinagem">Usinagem</option>
              <option value="Montagem">Montagem</option>
              <option value="Expedição">Expedição</option>
            </select>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn-export" @click="modalAberto = false">Cancelar</button>
            <button type="submit" class="btn-primary" :disabled="salvando">
              {{ salvando ? 'Salvando...' : 'Criar Pedido' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import api from '../services/api';

const pedidos = ref([]);
const clientes = ref([]);
const loading = ref(false);
const salvando = ref(false);
const modalAberto = ref(false);
const busca = ref('');
const filtroStatus = ref('');

const novoPedido = reactive({
  clienteId: '',
  empreendimento: '',
  projeto: '',
  prazoEntrega: '',
  etapaFabril: 'Corte CNC',
  status: 'No prazo'
});

const pedidosFiltrados = computed(() => {
  return pedidos.value.filter((p) => {
    const termo = busca.value.toLowerCase();
    const bateBusca =
      !termo ||
      (p.codigo || '').toLowerCase().includes(termo) ||
      (p.clienteNome || p.cliente?.nome || '').toLowerCase().includes(termo) ||
      (p.projeto || '').toLowerCase().includes(termo);

    const bateStatus = !filtroStatus.value || p.status === filtroStatus.value;
    return bateBusca && bateStatus;
  });
});

const totalAtrasados = computed(() =>
  pedidos.value.filter((p) => (p.status || '').toLowerCase().includes('atras')).length
);

const totalNoPrazo = computed(() => pedidos.value.length - totalAtrasados.value);

function formatarData(dataStr) {
  if (!dataStr) return '--/--/----';
  const d = new Date(dataStr);
  return isNaN(d.getTime()) ? dataStr : d.toLocaleDateString('pt-BR');
}

function statusClass(status) {
  const s = (status || '').toLowerCase();
  if (s.includes('conclu')) return 'done';
  if (s.includes('atras')) return 'late';
  return '';
}

async function carregarPedidos() {
  loading.value = true;
  try {
    const { data } = await api.get('/PedidoProducao');
    pedidos.value = Array.isArray(data) ? data : [];
  } finally {
    loading.value = false;
  }
}

async function abrirModal() {
  modalAberto.value = true;
  if (clientes.value.length === 0) {
    try {
      const { data } = await api.get('/Clientes');
      clientes.value = Array.isArray(data) ? data : [];
    } catch {
      clientes.value = [];
    }
  }
}

async function salvarPedido() {
  salvando.value = true;
  try {
    await api.post('/PedidoProducao', { ...novoPedido });
    modalAberto.value = false;
    Object.assign(novoPedido, {
      clienteId: '',
      empreendimento: '',
      projeto: '',
      prazoEntrega: '',
      etapaFabril: 'Corte CNC',
      status: 'No prazo'   
    });
    await carregarPedidos();
  } catch (err) {
    alert(err.response?.data?.mensagem || 'Erro ao criar ordem de produção.');
  } finally {
    salvando.value = false;
  }
}

onMounted(carregarPedidos);
</script>