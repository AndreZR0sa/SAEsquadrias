<template>
  <section class="content">
    <div class="page-header-row">
      <div class="page-heading">
        <span class="breadcrumb">INSTALAÇÕES & CAMPO</span>
        <h1>Instalações & Campo</h1>
        <p>Planeje as equipes, acompanhe as visitas técnicas e registre a execução em obra.</p>
      </div>

      <div class="header-actions">
        <button class="btn-export" @click="modalRelatorio = true">📸 Registrar Relatório c/ Foto</button>
        <button class="btn-primary" @click="abrirModalInstalacao">+ Nova Instalação</button>
      </div>
    </div>

    <!-- 4 CARDS DE MÉTRICAS -->
    <div class="kpi-grid-4">
      <article class="kpi-card compact">
        <span class="kpi-label">TOTAL NO MÊS</span>
        <div class="kpi-inline">
          <strong class="kpi-value">{{ instalacoes.length }}</strong>
          <span class="kpi-sub">instalações</span>
        </div>
      </article>

      <article class="kpi-card compact">
        <span class="kpi-label">EM ANDAMENTO</span>
        <div class="kpi-inline">
          <strong class="kpi-value">{{ contarStatus('andamento') }}</strong>
          <span class="kpi-sub">em campo</span>
        </div>
      </article>

      <article class="kpi-card compact">
        <span class="kpi-label">AGENDADAS</span>
        <div class="kpi-inline">
          <strong class="kpi-value">{{ contarStatus('agend') }}</strong>
          <span class="kpi-sub">esta semana</span>
        </div>
      </article>

      <article class="kpi-card compact">
        <span class="kpi-label">CONCLUÍDAS</span>
        <div class="kpi-inline">
          <strong class="kpi-value">{{ contarStatus('conclu') }}</strong>
          <span class="kpi-sub">finalizadas</span>
        </div>
      </article>
    </div>

    <!-- GRADE PRINCIPAL (2 COLUNAS) -->
    <div class="field-layout">
      <!-- COLUNA ESQUERDA: PROGRAMAÇÃO DE INSTALAÇÕES -->
      <section class="list-panel">
        <div class="panel-heading">
          <h2>Programação de Instalações</h2>
          <small>{{ instalacoesFiltradas.length }} serviços</small>
        </div>

        <div class="filter-bar">
          <div class="search-box">
            <span>🔍</span>
            <input v-model="busca" type="text" placeholder="Buscar obra, cliente ou equipe..." />
          </div>
          <select v-model="filtroStatus" class="filter-select">
            <option value="">Todos os status</option>
            <option value="Agendada">Agendada</option>
            <option value="Em andamento">Em andamento</option>
            <option value="Concluída">Concluída</option>
            <option value="Aguardando">Aguardando</option>
          </select>
        </div>

        <div v-if="loading" class="empty-state">Carregando agenda de campo...</div>

        <div v-else-if="instalacoesFiltradas.length === 0" class="empty-state">
          Nenhuma instalação encontrada.
        </div>

        <div v-else class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>DATA</th>
                <th>OBRA / CLIENTE</th>
                <th>EQUIPE / HORÁRIO</th>
                <th>STATUS</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="inst in instalacoesFiltradas" :key="inst.id" @click="abrirRelatorioParaObra(inst)">
                <td>
                  <span class="date-badge">
                    <small>{{ diaSemana(inst.dataInstalacao) }}</small>
                    <b>{{ diaNumero(inst.dataInstalacao) }}</b>
                  </span>
                </td>
                <td>
                  <b>{{ inst.clienteNome || inst.cliente?.nome || 'Cliente' }}</b>
                  <small>{{ inst.empreendimento || inst.endereco || 'Obra' }}</small>
                </td>
                <td>
                  <b>{{ inst.equipe || 'Equipe Alfa' }} · {{ inst.horario || '08:00' }}</b>
                  <small>{{ inst.tipoServico || 'Instalação em obra' }}</small>
                </td>
                <td>
                  <em :class="statusClass(inst.status)">{{ inst.status || 'Agendada' }}</em>
                </td>
                <td class="arrow">›</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="panel-footer">
          <span>Mostrando {{ instalacoesFiltradas.length }} instalações</span>
          <span class="footer-link">Clique em uma obra para anexar foto</span>
        </div>
      </section>

      <!-- COLUNA DIREITA: EQUIPES EM CAMPO -->
      <div class="side-column">
        <section class="list-panel teams-panel">
          <div class="panel-heading">
            <h2>Equipes em campo</h2>
            <small>{{ equipes.length }} equipes</small>
          </div>

          <div class="teams-list">
            <div v-for="eq in equipes" :key="eq.sigla" class="team-item">
              <span class="team-badge">{{ eq.sigla }}</span>
              <div class="team-info">
                <b>{{ eq.nome }}</b>
                <small>{{ eq.visitas }} visita(s) programada(s)</small>
              </div>
              <em :class="eq.badgeClass">{{ eq.status }}</em>
            </div>
          </div>

          <div class="panel-footer">
            <span class="footer-alert">
              <i class="dot-green"></i> Equipes sincronizadas com a agenda
            </span>
          </div>
        </section>
      </div>
    </div>

    <!-- MODAL NOVA INSTALAÇÃO -->
    <div v-if="modalInstalacao" class="modal-backdrop" @click.self="modalInstalacao = false">
      <div class="modal-card">
        <div class="modal-header">
          <h3>Agendar Instalação em Campo</h3>
          <button class="modal-close" @click="modalInstalacao = false">✕</button>
        </div>

        <form class="form-grid" @submit.prevent="salvarInstalacao">
          <div class="form-field">
            <label>Cliente</label>
            <select v-model="novaInstalacao.clienteId" required>
              <option value="" disabled>Selecione o cliente...</option>
              <option v-for="c in clientes" :key="c.id" :value="c.id">{{ c.nome }}</option>
            </select>
          </div>

          <div class="form-field">
            <label>Obra / Local</label>
            <input v-model="novaInstalacao.empreendimento" type="text" placeholder="Ex: Ed. Mirante Sul" required />
          </div>

          <div class="form-field">
            <label>Data e Horário</label>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
              <input v-model="novaInstalacao.dataInstalacao" type="date" required />
              <input v-model="novaInstalacao.horario" type="time" required />
            </div>
          </div>

          <div class="form-field">
            <label>Equipe Responsável</label>
            <select v-model="novaInstalacao.equipe">
              <option value="Equipe Alfa">Equipe Alfa</option>
              <option value="Equipe Bravo">Equipe Bravo</option>
              <option value="Equipe Charlie">Equipe Charlie</option>
            </select>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn-export" @click="modalInstalacao = false">Cancelar</button>
            <button type="submit" class="btn-primary" :disabled="salvando">
              {{ salvando ? 'Agendando...' : 'Confirmar Agendamento' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL RELATÓRIO DE CAMPO COM UPLOAD DE FOTO (ImagemService) -->
    <div v-if="modalRelatorio" class="modal-backdrop" @click.self="modalRelatorio = false">
      <div class="modal-card">
        <div class="modal-header">
          <h3>Relatório Técnico de Obra</h3>
          <button class="modal-close" @click="modalRelatorio = false">✕</button>
        </div>

        <form class="form-grid" @submit.prevent="enviarRelatorioComFoto">
          <div class="form-field">
            <label>Título / Etapa Executada</label>
            <input
              v-model="relatorio.titulo"
              type="text"
              placeholder="Ex: Vedação e instalação de fachada pele de vidro"
              required
            />
          </div>

          <div class="form-field">
            <label>Observações Técnicas</label>
            <textarea
              v-model="relatorio.descricao"
              rows="3"
              placeholder="Descreva o andamento, pendências ou vistorias..."
              required
            ></textarea>
          </div>

          <div class="form-field">
            <label>Evidência Fotográfica (.jpg, .png, .webp - máx 5MB)</label>
            <input type="file" accept="image/jpeg,image/png,image/webp" @change="selecionarArquivo" />
          </div>

          <div class="modal-actions">
            <button type="button" class="btn-export" @click="modalRelatorio = false">Cancelar</button>
            <button type="submit" class="btn-primary" :disabled="salvando">
              {{ salvando ? 'Enviando...' : 'Enviar Relatório' }}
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

const instalacoes = ref([]);
const clientes = ref([]);
const loading = ref(false);
const salvando = ref(false);
const modalInstalacao = ref(false);
const modalRelatorio = ref(false);
const busca = ref('');
const filtroStatus = ref('');

const novaInstalacao = reactive({
  clienteId: '',
  empreendimento: '',
  dataInstalacao: '',
  horario: '08:00',
  equipe: 'Equipe Alfa',
  status: 'Agendada'
});

const relatorio = reactive({
  instalacaoId: null,
  titulo: '',
  descricao: '',
  foto: null
});

const equipes = computed(() => [
  {
    sigla: 'A',
    nome: 'Equipe Alfa',
    visitas: instalacoes.value.filter((i) => i.equipe === 'Equipe Alfa').length,
    status: 'Em campo',
    badgeClass: 'done'
  },
  {
    sigla: 'B',
    nome: 'Equipe Bravo',
    visitas: instalacoes.value.filter((i) => i.equipe === 'Equipe Bravo').length,
    status: 'Agendada',
    badgeClass: ''
  },
  {
    sigla: 'C',
    nome: 'Equipe Charlie',
    visitas: instalacoes.value.filter((i) => i.equipe === 'Equipe Charlie').length,
    status: 'Aguardando',
    badgeClass: 'wait'
  }
]);

const instalacoesFiltradas = computed(() => {
  return instalacoes.value.filter((i) => {
    const termo = busca.value.toLowerCase();
    const bateBusca =
      !termo ||
      (i.clienteNome || i.cliente?.nome || '').toLowerCase().includes(termo) ||
      (i.empreendimento || '').toLowerCase().includes(termo) ||
      (i.equipe || '').toLowerCase().includes(termo);

    const bateStatus = !filtroStatus.value || i.status === filtroStatus.value;
    return bateBusca && bateStatus;
  });
});

function contarStatus(termo) {
  return instalacoes.value.filter((i) => (i.status || '').toLowerCase().includes(termo)).length;
}

function diaSemana(dataStr) {
  if (!dataStr) return 'SEG';
  const d = new Date(dataStr);
  return isNaN(d.getTime())
    ? 'DIA'
    : d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '').toUpperCase();
}

function diaNumero(dataStr) {
  if (!dataStr) return '01';
  const d = new Date(dataStr);
  return isNaN(d.getTime()) ? '--' : String(d.getDate()).padStart(2, '0');
}

function statusClass(status) {
  const s = (status || '').toLowerCase();
  if (s.includes('conclu')) return 'done';
  if (s.includes('aguard')) return 'wait';
  return '';
}

function selecionarArquivo(event) {
  const file = event.target.files?.[0];
  if (file) {
    relatorio.foto = file;
  }
}

function abrirRelatorioParaObra(inst) {
  relatorio.instalacaoId = inst.id;
  relatorio.titulo = `Vistoria - ${inst.empreendimento || inst.clienteNome || 'Obra'}`;
  relatorio.descricao = '';
  relatorio.foto = null;
  modalRelatorio.value = true;
}

async function carregarInstalacoes() {
  loading.value = true;
  try {
    const { data } = await api.get('/Instalacoes');
    instalacoes.value = Array.isArray(data) ? data : [];
  } finally {
    loading.value = false;
  }
}

async function abrirModalInstalacao() {
  modalInstalacao.value = true;
  if (clientes.value.length === 0) {
    try {
      const { data } = await api.get('/Clientes');
      clientes.value = Array.isArray(data) ? data : [];
    } catch {
      clientes.value = [];
    }
  }
}

async function salvarInstalacao() {
  salvando.value = true;
  try {
    await api.post('/Instalacoes', { ...novaInstalacao });
    modalInstalacao.value = false;
    await carregarInstalacoes();
  } catch (err) {
    alert(err.response?.data?.mensagem || 'Erro ao agendar instalação.');
  } finally {
    salvando.value = false;
  }
}

async function enviarRelatorioComFoto() {
  salvando.value = true;
  try {
    const formData = new FormData();
    formData.append('Titulo', relatorio.titulo);
    formData.append('Descricao', relatorio.descricao);
    if (relatorio.instalacaoId) {
      formData.append('InstalacaoId', relatorio.instalacaoId);
    }
    if (relatorio.foto) {
      formData.append('Foto', relatorio.foto);
    }

    await api.post('/Relatorios', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });

    modalRelatorio.value = false;
    alert('Relatório técnico registrado com sucesso!');
  } catch (err) {
    alert(err.response?.data?.mensagem || 'Erro ao enviar relatório com foto.');
  } finally {
    salvando.value = false;
  }
}

onMounted(carregarInstalacoes);
</script>

<style scoped>
.field-layout {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1.85fr 1fr;
  gap: 18px;
  align-items: stretch;
}

.side-column {
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 18px;
  overflow-y: auto;
}

.date-badge {
  width: 44px;
  height: 46px;
  border-radius: 8px;
  border: 1px solid rgba(69, 90, 120, 0.45);
  background: rgba(13, 32, 60, 0.8);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.date-badge small {
  margin-top: 0;
  font-size: 9px;
  font-weight: 600;
  color: var(--muted);
}

.date-badge b {
  font-size: 15px;
  line-height: 1.1;
}

.teams-list {
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.team-item {
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid rgba(69, 90, 120, 0.3);
  background: rgba(6, 20, 46, 0.42);
  display: flex;
  align-items: center;
  gap: 12px;
}

.team-badge {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  border: 1px solid rgba(69, 90, 120, 0.45);
  background: rgba(13, 32, 60, 0.9);
  display: grid;
  place-items: center;
  font-size: 13px;
  font-weight: 700;
  color: var(--text);
}

.team-info {
  flex: 1;
}

.team-info b {
  display: block;
  font-size: 13px;
  color: var(--text);
}

.team-info small {
  display: block;
  font-size: 12px;
  color: var(--muted);
}

.team-item em {
  display: inline-flex;
  justify-content: center;
  min-width: 84px;
  padding: 5px 12px;
  border-radius: 6px;
  border: 1px solid #1d4c77;
  background: #102e50;
  color: #93c5fd;
  font-size: 12px;
  font-style: normal;
  font-weight: 500;
}

.team-item em.done {
  color: #66e5b0;
  background: rgba(0, 170, 112, 0.14);
  border-color: #078b69;
}

.team-item em.wait {
  color: #cbd5e1;
  background: rgba(71, 85, 105, 0.25);
  border-color: rgba(100, 116, 139, 0.45);
}

@media (max-width: 1150px) {
  .field-layout { 
    grid-template-columns: 1fr;
  }
}
</style>