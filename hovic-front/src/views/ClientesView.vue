<template>
  <section class="content">
    <div class="page-header-row">
      <div class="page-heading">
        <span class="breadcrumb">CLIENTES</span>
        <h1>Gestão de Clientes</h1>
        <p>Cadastre e gerencie construtoras, escritórios de arquitetura e clientes finais.</p>
      </div>

      <div class="header-actions">
        <button class="btn-export" @click="carregarClientes">↻ Atualizar</button>
        <button class="btn-primary" @click="modalAberto = true">+ Novo Cliente</button>
      </div>
    </div>

    <div class="filter-bar-standalone">
      <div class="search-box">
        <span>🔍</span>
        <input v-model="busca" type="text" placeholder="Buscar por nome, CNPJ/CPF ou e-mail..." />
      </div>
      <select v-model="filtroTipo" class="filter-select">
        <option value="">Todos os segmentos</option>
        <option value="Construtora">Construtora</option>
        <option value="Arquitetura">Arquitetura</option>
        <option value="Residencial">Residencial</option>
      </select>
    </div>

    <section class="list-panel">
      <div class="panel-heading">
        <h2><span>👥</span> Carteira de Clientes</h2>
        <small><i></i> {{ clientesFiltrados.length }} clientes</small>
      </div>

      <div v-if="loading" class="empty-state">Carregando clientes...</div>

      <div v-else-if="clientesFiltrados.length === 0" class="empty-state">
        Nenhum cliente cadastrado.
      </div>

      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>CLIENTE / RAZÃO SOCIAL</th>
              <th>SEGMENTO</th>
              <th>DOCUMENTO</th>
              <th>CONTATO / E-MAIL</th>
              <th>CIDADE / UF</th>
              <th>STATUS</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="cli in clientesFiltrados" :key="cli.id">
              <td>
                <b>{{ cli.nome }}</b>
                <small>{{ cli.responsavel || 'Contato Principal' }}</small>
              </td>
              <td>{{ cli.segmento || 'Construtora' }}</td>
              <td>{{ cli.documento || cli.cnpjCpf || 'Não informado' }}</td>
              <td>
                <b>{{ cli.telefone || '(11) 99999-0000' }}</b>
                <small>{{ cli.email }}</small>
              </td>
              <td>{{ cli.cidade || 'São Paulo - SP' }}</td>
              <td>
                <em class="done">{{ cli.ativo === false ? 'Inativo' : 'Ativo' }}</em>
              </td>
              <td class="arrow">›</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="panel-footer">
        <span class="footer-alert"><i class="dot-green"></i> Base de clientes sincronizada</span>
        <span class="footer-link">{{ clientes.length }} registros no total</span>
      </div>
    </section>

    <!-- MODAL NOVO CLIENTE -->
    <div v-if="modalAberto" class="modal-backdrop" @click.self="modalAberto = false">
      <div class="modal-card">
        <div class="modal-header">
          <h3>Cadastrar Novo Cliente</h3>
          <button class="modal-close" @click="modalAberto = false">✕</button>
        </div>

        <form class="form-grid" @submit.prevent="salvarCliente">
          <div class="form-field">
            <label>Nome / Razão Social</label>
            <input v-model="novoCliente.nome" type="text" placeholder="Ex: Habitarte S.A." required />
          </div>

          <div class="form-field">
            <label>CNPJ ou CPF</label>
            <input v-model="novoCliente.documento" type="text" placeholder="00.000.000/0001-00" required />
          </div>

          <div class="form-field">
            <label>E-mail Corporativo</label>
            <input v-model="novoCliente.email" type="email" placeholder="contato@empresa.com.br" required />
          </div>

          <div class="form-field">
            <label>Telefone</label>
            <input v-model="novoCliente.telefone" type="text" placeholder="(11) 98888-7777" />
          </div>

          <div class="form-field">
            <label>Segmento</label>
            <select v-model="novoCliente.segmento">
              <option value="Construtora">Construtora</option>
              <option value="Arquitetura">Arquitetura</option>
              <option value="Residencial">Residencial</option>
            </select>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn-export" @click="modalAberto = false">Cancelar</button>
            <button type="submit" class="btn-primary" :disabled="salvando">
              {{ salvando ? 'Salvando...' : 'Salvar Cliente' }}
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

const clientes = ref([]);
const loading = ref(false);
const salvando = ref(false);
const modalAberto = ref(false);
const busca = ref('');
const filtroTipo = ref('');

const novoCliente = reactive({
  nome: '',
  documento: '',
  email: '',
  telefone: '',
  segmento: 'Construtora'
});

const clientesFiltrados = computed(() => {
  return clientes.value.filter((c) => {
    const termo = busca.value.toLowerCase();
    const bateBusca =
      !termo ||
      (c.nome || '').toLowerCase().includes(termo) ||
      (c.documento || c.cnpjCpf || '').toLowerCase().includes(termo) ||
      (c.email || '').toLowerCase().includes(termo);

    const bateTipo = !filtroTipo.value || c.segmento === filtroTipo.value;
    return bateBusca && bateTipo;
  });
});

async function carregarClientes() {
  loading.value = true;
  try {
    const { data } = await api.get('/Clientes');
    clientes.value = Array.isArray(data) ? data : [];
  } finally {
    loading.value = false;
  }
}

async function salvarCliente() {
  salvando.value = true;
  try {
    await api.post('/Clientes', { ...novoCliente });
    modalAberto.value = false;
    Object.assign(novoCliente, {
      nome: '',
      documento: '',
      email: '',
      telefone: '', 
      segmento: 'Construtora'
    }); 
    await carregarClientes();
  } catch (err) {
    alert(err.response?.data?.mensagem || 'Erro ao cadastrar cliente.');
  } finally {
    salvando.value = false;
  }
}

onMounted(carregarClientes);
</script>