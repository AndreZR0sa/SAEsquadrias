<template>
  <section class="content">
    <div class="page-header-row">
      <div class="page-heading">
        <span class="breadcrumb">FUNCIONÁRIOS</span>
        <h1>Equipe & Colaboradores</h1>
        <p>Cadastre funcionários, crie suas contas de acesso e gerencie as senhas.</p>
      </div>
      <div class="header-actions">
        <button class="btn-export" @click="carregarFuncionarios">↻ Atualizar</button>
        <button class="btn-primary" @click="abrirCadastro">+ Novo Funcionário</button>
      </div>
    </div>

    <div class="filter-bar-standalone">
      <div class="search-box">
        <span>🔍</span>
        <input v-model="busca" type="text" placeholder="Buscar por nome ou matrícula..." />
      </div>
      <select v-model="filtroCargo" class="filter-select">
        <option value="">Todos os cargos</option>
        <option v-for="cargo in cargos" :key="cargo" :value="cargo">{{ cargo }}</option>
      </select>
    </div>

    <section class="list-panel">
      <div class="panel-heading">
        <h2><span>🪪</span> Quadro de Colaboradores</h2>
        <small><i></i> {{ funcionariosFiltrados.length }} colaboradores</small>
      </div>

      <div v-if="loading" class="empty-state">Carregando equipe...</div>
      <div v-else-if="erro" class="empty-state">{{ erro }}</div>
      <div v-else-if="funcionariosFiltrados.length === 0" class="empty-state">
        Nenhum funcionário encontrado.
      </div>

      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>COLABORADOR</th>
              <th>MATRÍCULA</th>
              <th>CARGO</th>
              <th>EQUIPE</th>
              <th>STATUS</th>
              <th>CONTA DE ACESSO</th>
              <th>AÇÕES</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="func in funcionariosFiltrados" :key="func.id">
              <td><b>{{ func.nome }}</b><small>ID #{{ func.id }}</small></td>
              <td>{{ func.matricula }}</td>
              <td>{{ func.cargo }}</td>
              <td>{{ func.equipe }}</td>
              <td>
                <em :class="func.status === 'Ativo' ? 'done' : 'wait'">{{ func.status }}</em>
              </td>
              <td>
                <template v-if="func.possuiConta">
                  <em :class="func.status === 'Ativo' ? 'done' : 'wait'">
                    {{ func.status === 'Ativo' ? 'Criada' : 'Bloqueada' }}
                  </em>
                  <small class="account-login">{{ func.usuarioLogin }}</small>
                </template>
                <em v-else class="wait">Sem conta</em>
              </td>
              <td>
                <div class="row-actions">
                  <button class="btn-export" type="button" @click="abrirGerenciamentoConta(func)">
                    {{ func.possuiConta ? 'Trocar senha' : 'Criar conta' }}
                  </button>
                  <button class="btn-export" type="button" @click="alternarStatus(func)">
                    {{ func.status === 'Ativo' ? 'Inativar' : 'Ativar' }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="panel-footer">
        <span class="footer-alert"><i class="dot-green"></i> Cadastro integrado à API</span>
        <span class="footer-link">{{ totalRegistros }} funcionários cadastrados</span>
      </div>
    </section>

    <!-- Cadastro de funcionário e conta no mesmo formulário -->
    <div v-if="modalAberto" class="modal-backdrop" @click.self="fecharCadastro">
      <div class="modal-card employee-modal">
        <div class="modal-header">
          <div>
            <h3>Cadastrar Funcionário</h3>
            <p class="modal-subtitle">Os dados do funcionário e a conta serão salvos juntos.</p>
          </div>
          <button class="modal-close" type="button" @click="fecharCadastro">✕</button>
        </div>

        <form class="form-grid" @submit.prevent="salvarFuncionario">
          <div class="form-field">
            <label>Nome completo</label>
            <input v-model.trim="novoFunc.nome" type="text" autocomplete="name" required />
          </div>
          <div class="form-field">
            <label>Matrícula</label>
            <input v-model.trim="novoFunc.matricula" type="text" required />
          </div>
          <div class="form-field">
            <label>Cargo</label>
            <select v-model="novoFunc.cargo" required>
              <option v-for="cargo in cargos" :key="cargo" :value="cargo">{{ cargo }}</option>
            </select>
          </div>
          <div class="form-field">
            <label>Equipe</label>
            <select v-model="novoFunc.equipe" required>
              <option v-for="equipe in equipes" :key="equipe" :value="equipe">{{ equipe }}</option>
            </select>
          </div>

          <label class="checkbox-field account-checkbox">
            <input v-model="novoFunc.criarConta" type="checkbox" />
            <span><b>Criar conta de acesso agora</b><small>O funcionário poderá entrar no sistema após o cadastro.</small></span>
          </label>

          <template v-if="novoFunc.criarConta">
            <div class="form-field">
              <label>Usuário de acesso</label>
              <input v-model.trim="novoFunc.usuarioLogin" type="text" autocomplete="username" required />
            </div>
            <div class="form-field">
              <label>Senha inicial</label>
              <input v-model="novoFunc.senha" type="password" autocomplete="new-password" minlength="8" required />
            </div>
            <div class="form-field">
              <label>Confirmar senha</label>
              <input v-model="novoFunc.confirmarSenha" type="password" autocomplete="new-password" minlength="8" required />
            </div>
            <p class="form-hint">A senha precisa ter pelo menos 8 caracteres. Ela será armazenada com hash na API.</p>
          </template>

          <div class="modal-actions">
            <button type="button" class="btn-export" @click="fecharCadastro">Cancelar</button>
            <button type="submit" class="btn-primary" :disabled="salvando">
              {{ salvando ? 'Cadastrando...' : 'Cadastrar Funcionário' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Criar conta depois ou redefinir a senha -->
    <div v-if="contaModalAberto" class="modal-backdrop" @click.self="fecharModalConta">
      <div class="modal-card employee-modal">
        <div class="modal-header">
          <div>
            <h3>{{ funcionarioSelecionado?.possuiConta ? 'Gerenciar acesso' : 'Criar conta de acesso' }}</h3>
            <p class="modal-subtitle">{{ funcionarioSelecionado?.nome }}</p>
          </div>
          <button class="modal-close" type="button" @click="fecharModalConta">✕</button>
        </div>

        <form class="form-grid" @submit.prevent="salvarContaOuSenha">
          <div v-if="funcionarioSelecionado?.possuiConta" class="account-current">
            <span>Usuário vinculado</span>
            <strong>{{ funcionarioSelecionado.usuarioLogin }}</strong>
            <small>A senha atual não pode ser visualizada. Informe uma nova senha para redefini-la.</small>
          </div>
          <div v-else class="form-field">
            <label>Usuário de acesso</label>
            <input v-model.trim="contaForm.usuarioLogin" type="text" autocomplete="username" required />
          </div>

          <div class="form-field">
            <label>{{ funcionarioSelecionado?.possuiConta ? 'Nova senha' : 'Senha inicial' }}</label>
            <input v-model="contaForm.senha" type="password" autocomplete="new-password" minlength="8" required />
          </div>
          <div class="form-field">
            <label>Confirmar senha</label>
            <input v-model="contaForm.confirmarSenha" type="password" autocomplete="new-password" minlength="8" required />
          </div>
          <p class="form-hint">Use pelo menos 8 caracteres. A senha anterior será substituída.</p>

          <div class="modal-actions">
            <button type="button" class="btn-export" @click="fecharModalConta">Cancelar</button>
            <button type="submit" class="btn-primary" :disabled="salvandoConta">
              {{ salvandoConta ? 'Salvando...' : (funcionarioSelecionado?.possuiConta ? 'Redefinir senha' : 'Criar conta') }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import api, { mensagemErro } from '../services/api';

const cargos = ['Montante', 'Administrativo', 'Vendedor'];
const equipes = ['Campo', 'Produção', 'Escritório', 'Gestão', 'Comercial'];
const funcionarios = ref([]);
const totalRegistros = ref(0);
const loading = ref(false);
const salvando = ref(false);
const salvandoConta = ref(false);
const modalAberto = ref(false);
const contaModalAberto = ref(false);
const funcionarioSelecionado = ref(null);
const busca = ref('');
const filtroCargo = ref('');
const erro = ref('');

const estadoNovoFuncionario = () => ({
  nome: '',
  matricula: '',
  cargo: 'Montante',
  equipe: 'Produção',
  criarConta: true,
  usuarioLogin: '',
  senha: '',
  confirmarSenha: ''
});

const novoFunc = reactive(estadoNovoFuncionario());
const contaForm = reactive({ usuarioLogin: '', senha: '', confirmarSenha: '' });

const funcionariosFiltrados = computed(() => funcionarios.value.filter((f) => {
  const termo = busca.value.trim().toLocaleLowerCase('pt-BR');
  const nome = (f.nome || '').toLocaleLowerCase('pt-BR');
  const matricula = (f.matricula || '').toLocaleLowerCase('pt-BR');
  const buscaOk = !termo || nome.includes(termo) || matricula.includes(termo);
  return buscaOk && (!filtroCargo.value || f.cargo === filtroCargo.value);
}));

async function carregarFuncionarios() {
  loading.value = true;
  erro.value = '';
  try {
    const { data } = await api.get('/Funcionario', {
      params: { pagina: 1, quantidade: 100 }
    });
    funcionarios.value = data?.funcionarios || [];
    totalRegistros.value = data?.totalRegistros ?? funcionarios.value.length;
  } catch (error) {
    erro.value = mensagemErro(error, 'Não foi possível carregar os funcionários.');
  } finally {
    loading.value = false;
  }
}

function abrirCadastro() {
  Object.assign(novoFunc, estadoNovoFuncionario());
  modalAberto.value = true;
}

function fecharCadastro() {
  modalAberto.value = false;
}

async function salvarFuncionario() {
  if (novoFunc.criarConta && novoFunc.senha !== novoFunc.confirmarSenha) {
    alert('A confirmação da senha não confere.');
    return;
  }

  salvando.value = true;
  try {
    await api.post('/Funcionario', {
      nome: novoFunc.nome,
      matricula: novoFunc.matricula,
      cargo: novoFunc.cargo,
      equipe: novoFunc.equipe,
      criarConta: novoFunc.criarConta,
      usuarioLogin: novoFunc.criarConta ? novoFunc.usuarioLogin : null,
      senha: novoFunc.criarConta ? novoFunc.senha : null,
      confirmarSenha: novoFunc.criarConta ? novoFunc.confirmarSenha : null
    });

    modalAberto.value = false;
    Object.assign(novoFunc, estadoNovoFuncionario());
    await carregarFuncionarios();
  } catch (error) {
    alert(mensagemErro(error, 'Erro ao cadastrar funcionário e conta de acesso.'));
  } finally {
    salvando.value = false;
  }
}

function abrirGerenciamentoConta(funcionario) {
  funcionarioSelecionado.value = funcionario;
  Object.assign(contaForm, {
    usuarioLogin: funcionario.usuarioLogin || '',
    senha: '',
    confirmarSenha: ''
  });
  contaModalAberto.value = true;
}

function fecharModalConta() {
  contaModalAberto.value = false;
  funcionarioSelecionado.value = null;
  Object.assign(contaForm, { usuarioLogin: '', senha: '', confirmarSenha: '' });
}

async function salvarContaOuSenha() {
  const funcionario = funcionarioSelecionado.value;
  if (!funcionario) return;

  if (contaForm.senha !== contaForm.confirmarSenha) {
    alert('A confirmação da senha não confere.');
    return;
  }

  salvandoConta.value = true;
  try {
    if (funcionario.possuiConta) {
      await api.put(`/Funcionario/${funcionario.id}/senha`, {
        novaSenha: contaForm.senha,
        confirmarSenha: contaForm.confirmarSenha
      });
    } else {
      await api.post(`/Funcionario/${funcionario.id}/conta`, {
        usuarioLogin: contaForm.usuarioLogin,
        senha: contaForm.senha,
        confirmarSenha: contaForm.confirmarSenha
      });
    }

    fecharModalConta();
    await carregarFuncionarios();
  } catch (error) {
    alert(mensagemErro(error, 'Não foi possível salvar os dados da conta.'));
  } finally {
    salvandoConta.value = false;
  }
}

async function alternarStatus(funcionario) {
  const status = funcionario.status === 'Ativo' ? 'Inativo' : 'Ativo';
  const acao = status === 'Inativo' ? 'inativar' : 'reativar';
  if (!confirm(`Deseja ${acao} ${funcionario.nome}? A conta de acesso também será bloqueada ou reativada.`)) {
    return;
  }

  try {
    await api.patch(`/Funcionario/${funcionario.id}/status`, { status });
    await carregarFuncionarios();
  } catch (error) {
    alert(mensagemErro(error, 'Não foi possível alterar o status.'));
  }
}

onMounted(carregarFuncionarios);
</script>

<style scoped>
.employee-modal {
  max-width: 620px;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-subtitle {
  margin: 5px 0 0;
  color: var(--muted);
  font-size: 12px;
}

.account-checkbox {
  align-items: flex-start;
  padding: 12px;
  border: 1px solid rgba(89, 206, 216, 0.28);
  border-radius: 8px;
  background: rgba(89, 206, 216, 0.05);
}

.account-checkbox span {
  display: grid;
  gap: 4px;
}

.account-checkbox small,
.account-current small {
  color: var(--muted);
  font-size: 12px;
}

.account-login {
  display: block;
  margin-top: 4px;
  color: var(--muted);
}

.account-current {
  display: grid;
  gap: 6px;
  padding: 14px;
  border-radius: 8px;
  border: 1px solid rgba(89, 206, 216, 0.25);
  background: rgba(89, 206, 216, 0.05);
}

.account-current span {
  color: var(--muted);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

@media (max-width: 680px) {
  .employee-modal {
    padding: 18px;
  }
}
</style>
