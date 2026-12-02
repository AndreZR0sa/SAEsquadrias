<template>
  <section class="content">
    <div class="page-header-row">
      <div class="page-heading">
        <span class="breadcrumb">ORÇAMENTOS TÉCNICOS</span>
        <h1>Orçamentos Técnicos</h1>
        <p>Gerencie e acompanhe todos os orçamentos técnicos, do recebimento à aprovação.</p>
      </div>

      <div class="header-actions">
        <button class="btn-export" @click="carregarOrcamentos">↻ Atualizar</button>
        <button class="btn-primary" @click="abrirModal">+ Novo Orçamento</button>
      </div>
    </div>

    <div class="kpi-grid">
      <article class="kpi-card">
        <div class="kpi-icon blue">▤</div>
        <div class="kpi-data">
          <span class="kpi-label">TOTAL DE ORÇAMENTOS</span>
          <strong class="kpi-value">{{ orcamentos.length }}</strong>
          <span class="kpi-sub"><b class="trend-up">Propostas</b> registradas</span>
        </div>
      </article>

      <article class="kpi-card">
        <div class="kpi-icon cyan">☑</div>
        <div class="kpi-data">
          <span class="kpi-label">APROVADOS</span>
          <strong class="kpi-value">{{ totalAprovados }}</strong>
          <span class="kpi-sub"><b class="trend-up">Prontos</b> para produção</span>
        </div>
      </article>

      <article class="kpi-card">
        <div class="kpi-icon amber">🕒</div>
        <div class="kpi-data">
          <span class="kpi-label">EM ANÁLISE</span>
          <strong class="kpi-value">{{ totalEmAnalise }}</strong>
          <span class="kpi-sub">Aguardando retorno comercial</span>
        </div>
      </article>
    </div>

    <section class="list-panel">
      <div class="panel-heading">
        <h2><span>▤</span> Orçamentos Técnicos Recentes</h2>
        <small><i></i> {{ orcamentosFiltrados.length }} orçamentos</small>
      </div>

      <div class="filter-bar">
        <div class="search-box">
          <span>🔍</span>
          <input v-model="busca" type="text" placeholder="Buscar cliente, empreendimento ou projeto..." />
        </div>
        <select v-model="filtroStatus" class="filter-select">
          <option value="">Todos os status</option>
          <option value="Aprovado">Aprovado</option>
          <option value="Em análise">Em análise</option>
          <option value="Em revisão">Em revisão</option>
          <option value="Reprovado">Reprovado</option>
        </select>
      </div>

      <div v-if="loading" class="empty-state">Carregando orçamentos...</div>

      <div v-else-if="orcamentosFiltrados.length === 0" class="empty-state">
        Nenhum orçamento encontrado.
      </div>

      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nº ORÇAMENTO</th>
              <th>CLIENTE / EMPREENDIMENTO</th>
              <th>PROJETO</th>
              <th>VALOR TOTAL</th>
              <th>STATUS</th>
              <th>ATUALIZADO EM</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="orc in orcamentosFiltrados" :key="orc.id">
              <td>{{ String(orc.id).padStart(6, '0') }}</td>
              <td>
                <b>{{ orc.clienteNome || orc.cliente?.nome || 'Cliente' }}</b>
                <small>{{ orc.empreendimento || 'Obra' }}</small>
              </td>
              <td>{{ orc.projeto || orc.descricao }}</td>
              <td><b>{{ formatarMoeda(orc.valorTotal) }}</b></td>
              <td>
                <em :class="statusClass(orc.status)">{{ orc.status || 'Em análise' }}</em>
              </td>
              <td>{{ formatarData(orc.dataAtualizacao || orc.dataCriacao) }}</td>
              <td class="arrow">›</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="panel-footer">
        <span class="footer-alert">
          <i class="dot-green"></i> Documentação técnica vinculada aos orçamentos
        </span>
        <span class="footer-link">Teto de desconto técnico: 7,0%</span>
      </div>
    </section>

    <!-- MODAL NOVO ORÇAMENTO -->
    <div v-if="modalAberto" class="modal-backdrop" @click.self="modalAberto = false">
      <div class="modal-card">
        <div class="modal-header">
          <h3>Novo Orçamento Técnico</h3>
          <button class="modal-close" @click="modalAberto = false">✕</button>
        </div>

        <form class="form-grid" @submit.prevent="salvarOrcamento">
          <div class="form-field">
            <label>Cliente</label>
            <select v-model="novoOrcamento.clienteId" required>
              <option value="" disabled>Selecione um cliente...</option>
              <option v-for="c in clientes" :key="c.id" :value="c.id">
                {{ c.nome }}
              </option>
            </select>
          </div>

          <div class="form-field">
            <label>Empreendimento</label>
            <input v-model="novoOrcamento.empreendimento" type="text" placeholder="Ex: Torre Atlântico" required />
          </div>

          <div class="form-field">
            <label>Tipo de Projeto</label>
            <input v-model="novoOrcamento.projeto" type="text" placeholder="Ex: Hotelaria / Glazing" required />
          </div>

          <div class="form-field">
            <label>Valor Total (R$)</label>
            <input v-model.number="novoOrcamento.valorTotal" type="number" step="0.01" min="0" required />
          </div>

          <div class="form-field">
            <label>Status Inicial</label>
            <select v-model="novoOrcamento.status">
              <option value="Em análise">Em análise</option>
              <option value="Em revisão">Em revisão</option>
              <option value="Aprovado">Aprovado</option>
            </select>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn-export" @click="modalAberto = false">Cancelar</button>
            <button type="submit" class="btn-primary" :disabled="salvando">
              {{ salvando ? 'Salvando...' : 'Salvar Orçamento' }}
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

const orcamentos = ref([]);
const clientes = ref([]);
const loading = ref(false);
const salvando = ref(false);
const modalAberto = ref(false);
const busca = ref('');
const filtroStatus = ref('');

const novoOrcamento = reactive({
  clienteId: '',
  empreendimento: '',
  projeto: '',
  valorTotal: 0,
  status: 'Em análise'
});

const orcamentosFiltrados = computed(() => {
  return orcamentos.value.filter((o) => {
    const termo = busca.value.toLowerCase();
    const bateBusca =
      !termo ||
      (o.clienteNome || o.cliente?.nome || '').toLowerCase().includes(termo) ||
      (o.empreendimento || '').toLowerCase().includes(termo) ||
      (o.projeto || '').toLowerCase().includes(termo);

    const bateStatus = !filtroStatus.value || o.status === filtroStatus.value;
    return bateBusca && bateStatus;
  });
});

const totalAprovados = computed(() =>
  orcamentos.value.filter((o) => (o.status || '').toLowerCase().includes('aprov')).length
);

const totalEmAnalise = computed(() =>
  orcamentos.value.filter((o) => (o.status || '').toLowerCase().includes('anál')).length
);

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarData(dataStr) {
  if (!dataStr) return new Date().toLocaleDateString('pt-BR');
  const d = new Date(dataStr);
  return isNaN(d.getTime()) ? dataStr : d.toLocaleDateString('pt-BR');
}

function statusClass(status) {
  const s = (status || '').toLowerCase();
  if (s.includes('aprov')) return 'done';
  if (s.includes('reprov')) return 'late';
  return '';
}

async function carregarOrcamentos() {
  loading.value = true;
  try {
    const { data } = await api.get('/Orcamentos');
    orcamentos.value = Array.isArray(data) ? data : [];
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

async function salvarOrcamento() {
  salvando.value = true;
  try {
    await api.post('/Orcamentos', { ...novoOrcamento });
    modalAberto.value = false;
    Object.assign(novoOrcamento, {
      clienteId: '',
      empreendimento: '',
      projeto: '',
      valorTotal: 0,
      status: 'Em análise'    
    });
    await carregarOrcamentos();
  } catch (err) {
    alert(err.response?.data?.mensagem || 'Erro ao salvar orçamento.');
  } finally {
    salvando.value = false;
  }
}

onMounted(carregarOrcamentos);
</script>