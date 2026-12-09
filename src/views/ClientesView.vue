<template>
  <section class="content">
    <FluxoProcesso atual="clientes" />
    <div class="page-header-row">
      <div class="page-heading">
        <span class="breadcrumb">CLIENTES</span>
        <h1>Gestão de Clientes</h1>
        <p>Cadastre clientes e construtoras e acompanhe o vendedor responsável e as obras vinculadas.</p>
      </div>
      <div class="header-actions">
        <button class="btn-export" @click="carregarDados">↻ Atualizar</button>
        <button class="btn-primary" @click="abrirModal">+ Novo Cliente</button>
      </div>
    </div>

    <div class="filter-bar-standalone">
      <div class="search-box">
        <span>🔍</span>
        <input v-model="busca" type="text" placeholder="Buscar por nome ou empreendimento..." />
      </div>
      <select v-model="filtroTipo" class="filter-select">
        <option value="">Todos os segmentos</option>
        <option value="Cliente">Cliente</option>
        <option value="Construtora">Construtora</option>
      </select>
    </div>

    <section class="list-panel">
      <div class="panel-heading">
        <h2><span>👥</span> Carteira de Clientes</h2>
        <small><i></i> {{ clientesFiltrados.length }} clientes</small>
      </div>
      <div v-if="loading" class="empty-state">Carregando clientes...</div>
      <div v-else-if="erro" class="empty-state">{{ erro }}</div>
      <div v-else-if="clientesFiltrados.length === 0" class="empty-state">Nenhum cliente cadastrado.</div>
      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>CLIENTE / RAZÃO SOCIAL</th>
              <th>SEGMENTO</th>
              <th>EMPREENDIMENTO</th>
              <th>VENDEDOR RESPONSÁVEL</th>
              <th>OBRAS</th>
              <th>STATUS</th>
              <th>AÇÃO</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="cliente in clientesFiltrados" :key="cliente.id">
              <td><b>{{ cliente.nome }}</b><small>ID #{{ cliente.id }}</small></td>
              <td>{{ cliente.segmento }}</td>
              <td>{{ cliente.empreendimento || '—' }}</td>
              <td>{{ cliente.nomeVendedor || '—' }}</td>
              <td>{{ cliente.quantidadeObras ?? 0 }}</td>
              <td><em :class="cliente.status === 'Ativo' ? 'done' : 'wait'">{{ cliente.status }}</em></td>
              <td>
                <button class="btn-export" type="button" @click="alternarStatus(cliente)">
                  {{ cliente.status === 'Ativo' ? 'Inativar' : 'Ativar' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="panel-footer">
        <span class="footer-alert"><i class="dot-green"></i> Dados sincronizados com a API</span>
        <span class="footer-link">{{ clientes.length }} registros no total</span>
      </div>
    </section>

    <div v-if="modalAberto" class="modal-backdrop" @click.self="modalAberto = false">
      <div class="modal-card">
        <div class="modal-header">
          <h3>Cadastrar Novo Cliente</h3>
          <button class="modal-close" type="button" @click="modalAberto = false">✕</button>
        </div>
        <form class="form-grid" @submit.prevent="salvarCliente">
          <div class="form-field">
            <label>Nome / Razão Social</label>
            <input v-model.trim="novoCliente.nome" type="text" placeholder="Nome do cliente" required />
          </div>
          <div class="form-field">
            <label>Empreendimento (opcional)</label>
            <input v-model.trim="novoCliente.empreendimento" type="text" placeholder="Nome do empreendimento" />
          </div>
          <div class="form-field">
            <label>Segmento</label>
            <select v-model="novoCliente.segmento">
              <option value="Cliente">Cliente</option>
              <option value="Construtora">Construtora</option>
            </select>
          </div>
          <div class="form-field">
            <label>Vendedor responsável</label>
            <select v-model.number="novoCliente.vendedorId" required>
              <option :value="0" disabled>Selecione um vendedor...</option>
              <option v-for="vendedor in vendedores" :key="vendedor.id" :value="vendedor.id">
                {{ vendedor.nome }} · {{ vendedor.matricula }}
              </option>
            </select>
          </div>
          <label v-if="novoCliente.segmento === 'Construtora'" class="form-field checkbox-field">
            <input v-model="novoCliente.homologada" type="checkbox" />
            Construtora homologada
          </label>
          <p v-if="vendedores.length === 0" class="form-hint">Não há funcionários ativos com cargo Vendedor. Cadastre ou ative um vendedor antes de criar o cliente.</p>
          <div class="modal-actions">
            <button type="button" class="btn-export" @click="modalAberto = false">Cancelar</button>
            <button type="submit" class="btn-primary" :disabled="salvando || vendedores.length === 0">
              {{ salvando ? 'Salvando...' : 'Salvar Cliente' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </section>
</template>

<script setup>
import FluxoProcesso from '../components/FluxoProcesso.vue';
import { ref, reactive, computed, onMounted } from 'vue';
import api, { mensagemErro } from '../services/api';

const clientes = ref([]);
const funcionarios = ref([]);
const loading = ref(false);
const salvando = ref(false);
const modalAberto = ref(false);
const busca = ref('');
const filtroTipo = ref('');
const erro = ref('');

const novoCliente = reactive({ nome: '', empreendimento: '', segmento: 'Construtora', vendedorId: 0, homologada: false });
const vendedores = computed(() => funcionarios.value.filter((f) => f.cargo === 'Vendedor' && f.status === 'Ativo'));

const clientesFiltrados = computed(() => clientes.value.filter((c) => {
  const termo = busca.value.trim().toLocaleLowerCase('pt-BR');
  const buscaOk = !termo || (c.nome || '').toLocaleLowerCase('pt-BR').includes(termo) || (c.empreendimento || '').toLocaleLowerCase('pt-BR').includes(termo);
  return buscaOk && (!filtroTipo.value || c.segmento === filtroTipo.value);
}));

async function carregarDados() {
  loading.value = true;
  erro.value = '';
  try {
    const [clientesRes, funcionariosRes] = await Promise.all([
      api.get('/Cliente'),
      api.get('/Funcionario', { params: { pagina: 1, quantidade: 100 } })
    ]);
    clientes.value = Array.isArray(clientesRes.data) ? clientesRes.data : [];
    funcionarios.value = funcionariosRes.data?.funcionarios || [];
  } catch (error) {
    erro.value = mensagemErro(error, 'Não foi possível carregar clientes e vendedores.');
  } finally {
    loading.value = false;
  }
}

async function abrirModal() {
  await carregarDados();
  novoCliente.vendedorId = vendedores.value[0]?.id || 0;
  modalAberto.value = true;
}

async function salvarCliente() {
  salvando.value = true;
  try {
    await api.post('/Cliente', {
      nome: novoCliente.nome,
      empreendimento: novoCliente.empreendimento || null,
      segmento: novoCliente.segmento,
      vendedorId: novoCliente.vendedorId,
      homologada: novoCliente.segmento === 'Construtora' && novoCliente.homologada
    });
    modalAberto.value = false;
    Object.assign(novoCliente, { nome: '', empreendimento: '', segmento: 'Construtora', vendedorId: vendedores.value[0]?.id || 0, homologada: false });
    await carregarDados();
  } catch (error) {
    alert(mensagemErro(error, 'Erro ao cadastrar cliente.'));
  } finally {
    salvando.value = false;
  }
}

async function alternarStatus(cliente) {
  const status = cliente.status === 'Ativo' ? 'Inativo' : 'Ativo';
  try {
    await api.patch(`/Cliente/${cliente.id}/status`, { status });
    await carregarDados();
  } catch (error) {
    alert(mensagemErro(error, 'Não foi possível alterar o status do cliente.'));
  }
}

onMounted(carregarDados);
</script>
