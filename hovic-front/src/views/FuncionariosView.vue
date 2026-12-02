<template>
  <section class="content">
    <div class="page-header-row">
      <div class="page-heading">
        <span class="breadcrumb">FUNCIONÁRIOS</span>
        <h1>Equipe & Colaboradores</h1>
        <p>Gerencie engenheiros, projetistas, operadores CNC e equipes de instalação.</p>
      </div>

      <div class="header-actions">
        <button class="btn-export" @click="carregarFuncionarios">↻ Atualizar</button>
        <button class="btn-primary" @click="modalAberto = true">+ Novo Funcionário</button>
      </div>
    </div>

    <div class="filter-bar-standalone">
      <div class="search-box">
        <span>🔍</span>
        <input v-model="busca" type="text" placeholder="Buscar por nome, matrícula ou e-mail..." />
      </div>
      <select v-model="filtroCargo" class="filter-select">
        <option value="">Todos os cargos</option>
        <option value="Engenheiro">Engenheiro</option>
        <option value="Projetista">Projetista</option>
        <option value="Operador CNC">Operador CNC</option>
        <option value="Instalador">Instalador</option>
        <option value="RH / Operações">RH / Operações</option>
      </select>
    </div>

    <section class="list-panel">
      <div class="panel-heading">
        <h2><span>🪪</span> Quadro de Colaboradores</h2>
        <small><i></i> {{ funcionariosFiltrados.length }} colaboradores</small>
      </div>

      <div v-if="loading" class="empty-state">Carregando equipe...</div>

      <div v-else-if="funcionariosFiltrados.length === 0" class="empty-state">
        Nenhum funcionário encontrado.
      </div>

      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>COLABORADOR</th>
              <th>CARGO / FUNÇÃO</th>
              <th>SETOR</th>
              <th>E-MAIL</th>
              <th>STATUS</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="func in funcionariosFiltrados" :key="func.id">
              <td>
                <b>{{ func.nome }}</b>
                <small>Matrícula #{{ String(func.id).padStart(4, '0') }}</small>
              </td>
              <td>{{ func.cargo || 'Operações' }}</td>
              <td>{{ func.setor || 'Produção & Engenharia' }}</td>
              <td>{{ func.email }}</td>
              <td>
                <em :class="func.ativo === false ? 'wait' : 'done'">
                  {{ func.ativo === false ? 'Afastado' : 'Ativo' }}
                </em>
              </td>
              <td class="arrow">›</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="panel-footer">
        <span class="footer-alert"><i class="dot-green"></i> Controle de acesso integrado ao RH</span>
        <span class="footer-link">{{ funcionarios.length }} colaboradores ativos</span>
      </div>
    </section>

    <!-- MODAL NOVO FUNCIONÁRIO -->
    <div v-if="modalAberto" class="modal-backdrop" @click.self="modalAberto = false">
      <div class="modal-card">
        <div class="modal-header">
          <h3>Cadastrar Colaborador</h3>
          <button class="modal-close" @click="modalAberto = false">✕</button>
        </div>

        <form class="form-grid" @submit.prevent="salvarFuncionario">
          <div class="form-field">
            <label>Nome Completo</label>
            <input v-model="novoFunc.nome" type="text" placeholder="Ex: Roberto Alencar" required />
          </div>

          <div class="form-field">
            <label>E-mail Corporativo</label>
            <input v-model="novoFunc.email" type="email" placeholder="roberto@saesquadrias.com.br" required />
          </div>

          <div class="form-field">
            <label>Senha de Acesso</label>
            <input v-model="novoFunc.senha" type="password" placeholder="Mínimo 6 caracteres" required />
          </div>

          <div class="form-field">
            <label>Cargo / Perfil</label>
            <select v-model="novoFunc.cargo">
              <option value="Engenheiro">Engenheiro</option>
              <option value="Projetista">Projetista</option>
              <option value="Operador CNC">Operador CNC</option>
              <option value="Instalador">Instalador</option>
              <option value="RH / Operações">RH / Operações</option>
            </select>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn-export" @click="modalAberto = false">Cancelar</button>
            <button type="submit" class="btn-primary" :disabled="salvando">
              {{ salvando ? 'Cadastrando...' : 'Cadastrar Colaborador' }}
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

const funcionarios = ref([]);
const loading = ref(false);
const salvando = ref(false);
const modalAberto = ref(false);
const busca = ref('');
const filtroCargo = ref('');

const novoFunc = reactive({
  nome: '',
  email: '',
  senha: '',
  cargo: 'Operador CNC'
});

const funcionariosFiltrados = computed(() => {
  return funcionarios.value.filter((f) => {
    const termo = busca.value.toLowerCase();
    const bateBusca =
      !termo ||
      (f.nome || '').toLowerCase().includes(termo) ||
      (f.email || '').toLowerCase().includes(termo);

    const bateCargo = !filtroCargo.value || f.cargo === filtroCargo.value;
    return bateBusca && bateCargo;
  }); 
});

async function carregarFuncionarios() {
  loading.value = true;
  try {
    const { data } = await api.get('/Funcionarios');
    funcionarios.value = Array.isArray(data) ? data : [];
  } finally {
    loading.value = false;
  }
}

async function salvarFuncionario() {
  salvando.value = true;
  try {
    await api.post('/Funcionarios', { ...novoFunc });
    modalAberto.value = false;
    Object.assign(novoFunc, {
      nome: '',
      email: '',
      senha: '',
      cargo: 'Operador CNC'
    });
    await carregarFuncionarios();
  } catch (err) {
    alert(err.response?.data?.mensagem || 'Erro ao cadastrar colaborador.');
  } finally {
    salvando.value = false;
  }
}

onMounted(carregarFuncionarios);
</script>