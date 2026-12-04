<template>
  <section class="content">
    <div class="page-header-row">
      <div class="page-heading"><span class="breadcrumb">INSTALAÇÕES & CAMPO</span><h1>Instalações & Campo</h1><p>Agende serviços por obra, aloque equipes e atualize a execução em campo.</p></div>
      <div class="header-actions"><button class="btn-export" type="button" @click="gerarDocumento">⇩ Gerar documento</button><button class="btn-export" @click="abrirModalEquipe">+ Nova Equipe</button><button class="btn-primary" @click="abrirModalInstalacao">+ Nova Instalação</button></div>
    </div>

    <div class="kpi-grid-4">
      <article class="kpi-card compact"><span class="kpi-label">TOTAL DE INSTALAÇÕES</span><div class="kpi-inline"><strong class="kpi-value">{{ instalacoes.length }}</strong><span class="kpi-sub">agendamentos</span></div></article>
      <article class="kpi-card compact"><span class="kpi-label">EM ANDAMENTO</span><div class="kpi-inline"><strong class="kpi-value">{{ contarStatus('EmAndamento') }}</strong><span class="kpi-sub">em campo</span></div></article>
      <article class="kpi-card compact"><span class="kpi-label">AGENDADAS</span><div class="kpi-inline"><strong class="kpi-value">{{ contarStatus('Agendada') }}</strong><span class="kpi-sub">aguardando execução</span></div></article>
      <article class="kpi-card compact"><span class="kpi-label">CONCLUÍDAS</span><div class="kpi-inline"><strong class="kpi-value">{{ contarStatus('Concluida') }}</strong><span class="kpi-sub">finalizadas</span></div></article>
    </div>

    <div class="field-layout">
      <section class="list-panel">
        <div class="panel-heading"><h2>Programação de Instalações</h2><small>{{ instalacoesFiltradas.length }} serviços</small></div>
        <div class="filter-bar"><div class="search-box"><span>🔍</span><input v-model="busca" type="text" placeholder="Buscar obra, cliente ou equipe..." /></div><select v-model="filtroStatus" class="filter-select"><option value="">Todos os status</option><option value="Agendada">Agendada</option><option value="EmAndamento">Em andamento</option><option value="Concluida">Concluída</option><option value="Cancelada">Cancelada</option></select></div>
        <div v-if="loading" class="empty-state">Carregando agenda de campo...</div><div v-else-if="erro" class="empty-state">{{ erro }}</div><div v-else-if="instalacoesFiltradas.length === 0" class="empty-state">Nenhuma instalação encontrada.</div>
        <div v-else class="table-wrap"><table><thead><tr><th>DATA</th><th>OBRA / CLIENTE</th><th>EQUIPE / HORÁRIO</th><th>STATUS</th><th>AÇÃO</th></tr></thead><tbody>
          <tr v-for="inst in instalacoesFiltradas" :key="inst.id"><td><span class="date-badge"><small>{{ diaSemana(inst.dataInstalacao) }}</small><b>{{ diaNumero(inst.dataInstalacao) }}</b></span></td><td><b>{{ inst.nomeCliente }}</b><small>{{ inst.nomeObra }} · {{ inst.regiao }}</small></td><td><b>{{ inst.nomeEquipe }} · {{ formatarHora(inst.horaInicio) }}–{{ formatarHora(inst.horaFim) }}</b><small>{{ (inst.integrantes || []).join(', ') }}</small></td><td><em :class="statusClass(inst.status)">{{ statusLabel(inst.status) }}</em></td><td><div class="row-actions"><button v-if="inst.status === 'Agendada'" class="btn-export" type="button" @click="alterarStatus(inst, 'EmAndamento')">Iniciar</button><button v-if="inst.status === 'EmAndamento'" class="btn-export" type="button" @click="alterarStatus(inst, 'Concluida')">Concluir</button><button v-if="!['Concluida', 'Cancelada'].includes(inst.status)" class="btn-export" type="button" @click="alterarStatus(inst, 'Cancelada')">Cancelar</button></div></td></tr>
        </tbody></table></div>
        <div class="panel-footer"><span>Mostrando {{ instalacoesFiltradas.length }} instalações</span><span class="footer-link">Atualização pela API</span></div>
      </section>
      <div class="side-column">
        <section class="list-panel teams-panel"><div class="panel-heading"><h2>Equipes de instalação</h2><small>{{ equipes.length }} equipes</small></div>
          <div v-if="equipes.length === 0" class="empty-state">Nenhuma equipe cadastrada.</div>
          <div v-else class="teams-list"><div v-for="(equipe, index) in equipes" :key="equipe.id" class="team-item"><span class="team-badge">{{ String.fromCharCode(65 + (index % 26)) }}</span><div class="team-info"><b>{{ equipe.nome }}</b><small>{{ (equipe.integrantes || []).join(', ') || 'Sem integrantes' }}</small></div><em :class="equipe.status === 'Ativa' ? 'done' : 'wait'">{{ equipe.status }}</em></div></div>
          <div class="panel-footer"><span class="footer-alert"><i class="dot-green"></i> Equipes cadastradas na API</span></div>
        </section>
      </div>
    </div>

    <div v-if="modalInstalacao" class="modal-backdrop" @click.self="modalInstalacao = false"><div class="modal-card"><div class="modal-header"><h3>Agendar Instalação</h3><button class="modal-close" type="button" @click="modalInstalacao = false">✕</button></div><form class="form-grid" @submit.prevent="salvarInstalacao">
      <div class="form-field"><label>Obra</label><select v-model.number="novaInstalacao.obraId" required><option :value="0" disabled>Selecione uma obra...</option><option v-for="obra in obrasDisponiveis" :key="obra.id" :value="obra.id">{{ obra.nome }} · {{ obra.nomeCliente }}</option></select></div>
      <div class="form-field"><label>Equipe</label><select v-model.number="novaInstalacao.equipeInstalacaoId" required><option :value="0" disabled>Selecione uma equipe...</option><option v-for="equipe in equipesAtivas" :key="equipe.id" :value="equipe.id">{{ equipe.nome }}</option></select></div>
      <div class="form-field"><label>Data</label><input v-model="novaInstalacao.dataInstalacao" type="date" required /></div>
      <div class="form-field"><label>Horário de início</label><input v-model="novaInstalacao.horaInicio" type="time" required /></div>
      <div class="form-field"><label>Horário de término</label><input v-model="novaInstalacao.horaFim" type="time" required /></div>
      <div class="form-field"><label>Observação</label><textarea v-model.trim="novaInstalacao.observacao" rows="3" placeholder="Detalhes do serviço (opcional)"></textarea></div>
      <p v-if="!obrasDisponiveis.length" class="form-hint">Cadastre uma obra ativa antes de agendar uma instalação.</p><p v-if="!equipesAtivas.length" class="form-hint">Cadastre uma equipe ativa antes de agendar.</p>
      <div class="modal-actions"><button type="button" class="btn-export" @click="modalInstalacao = false">Cancelar</button><button type="submit" class="btn-primary" :disabled="salvando || !obrasDisponiveis.length || !equipesAtivas.length">{{ salvando ? 'Agendando...' : 'Confirmar Agendamento' }}</button></div>
    </form></div></div>

    <div v-if="modalEquipe" class="modal-backdrop" @click.self="modalEquipe = false"><div class="modal-card"><div class="modal-header"><h3>Nova Equipe de Instalação</h3><button class="modal-close" type="button" @click="modalEquipe = false">✕</button></div><form class="form-grid" @submit.prevent="salvarEquipe"><div class="form-field"><label>Nome da equipe</label><input v-model.trim="novaEquipe.nome" type="text" required /></div><div class="form-field"><label>Funcionários integrantes</label><div class="employee-check-list"><label v-for="func in funcionariosAtivos" :key="func.id"><input v-model="novaEquipe.funcionariosIds" type="checkbox" :value="func.id" /> {{ func.nome }} · {{ func.equipe }}</label></div></div><p v-if="funcionariosAtivos.length === 0" class="form-hint">Não há funcionários ativos disponíveis.</p><div class="modal-actions"><button type="button" class="btn-export" @click="modalEquipe = false">Cancelar</button><button type="submit" class="btn-primary" :disabled="salvando || novaEquipe.funcionariosIds.length === 0">{{ salvando ? 'Salvando...' : 'Criar Equipe' }}</button></div></form></div></div>
  </section>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import api, { mensagemErro } from '../services/api';
import { abrirDocumento } from '../services/documentos';

const instalacoes = ref([]); const obras = ref([]); const equipes = ref([]); const funcionarios = ref([]);
const loading = ref(false); const salvando = ref(false); const modalInstalacao = ref(false); const modalEquipe = ref(false); const busca = ref(''); const filtroStatus = ref(''); const erro = ref('');
const novaInstalacao = reactive({ obraId: 0, equipeInstalacaoId: 0, dataInstalacao: '', horaInicio: '08:00', horaFim: '12:00', observacao: '' });
const novaEquipe = reactive({ nome: '', funcionariosIds: [] });
const equipesAtivas = computed(() => equipes.value.filter((e) => e.status === 'Ativa'));
const funcionariosAtivos = computed(() => funcionarios.value.filter((f) => f.status === 'Ativo'));
const obrasDisponiveis = computed(() => obras.value.filter((o) => !['Concluida', 'Cancelada'].includes(o.status)));
const instalacoesFiltradas = computed(() => instalacoes.value.filter((i) => {
  const termo = busca.value.trim().toLocaleLowerCase('pt-BR');
  const texto = `${i.nomeObra || ''} ${i.nomeCliente || ''} ${i.nomeEquipe || ''}`.toLocaleLowerCase('pt-BR');
  return (!termo || texto.includes(termo)) && (!filtroStatus.value || i.status === filtroStatus.value);
}));
function contarStatus(status) { return instalacoes.value.filter((i) => i.status === status).length; }
function diaSemana(date) { if (!date) return '—'; const d = new Date(date); return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '').toUpperCase(); }
function diaNumero(date) { if (!date) return '--'; const d = new Date(date); return Number.isNaN(d.getTime()) ? '--' : String(d.getDate()).padStart(2, '0'); }
function formatarHora(time) { return String(time || '').slice(0, 5) || '--:--'; }
function statusLabel(status) { return ({ Agendada: 'Agendada', EmAndamento: 'Em andamento', Concluida: 'Concluída', Cancelada: 'Cancelada' })[status] || status; }
function statusClass(status) { if (status === 'Concluida') return 'done'; if (status === 'Cancelada') return 'late'; if (status === 'Agendada') return 'wait'; return ''; }
function formatarDataDocumento(valor) {
  if (!valor) return '—';
  const texto = String(valor);
  const partes = texto.slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (partes) return `${partes[3]}/${partes[2]}/${partes[1]}`;
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? '—' : data.toLocaleDateString('pt-BR');
}
function contarStatusFiltradas(status) {
  return instalacoesFiltradas.value.filter((inst) => inst.status === status).length;
}
function gerarDocumento() {
  const linhasInstalacoes = instalacoesFiltradas.value.map((inst) => [
    `#${inst.id}`,
    formatarDataDocumento(inst.dataInstalacao),
    `${formatarHora(inst.horaInicio)}–${formatarHora(inst.horaFim)}`,
    inst.nomeObra || '—',
    inst.nomeCliente || '—',
    inst.regiao || '—',
    inst.nomeEquipe || '—',
    (inst.integrantes || []).join(', ') || 'Sem integrantes',
    statusLabel(inst.status),
    inst.observacao || '—'
  ]);
  const linhasEquipes = equipes.value.map((equipe) => [
    `#${equipe.id}`,
    equipe.nome,
    (equipe.integrantes || []).join(', ') || 'Sem integrantes',
    equipe.status || '—'
  ]);

  abrirDocumento({
    titulo: 'Instalações e Campo',
    subtitulo: `Programação de instalações, equipes e execução em campo. Lista de instalações conforme busca e status selecionados: ${busca.value || 'sem busca'} · ${filtroStatus.value ? statusLabel(filtroStatus.value) : 'todos os status'}.`,
    indicadores: [
      { rotulo: 'Instalações exibidas', valor: instalacoesFiltradas.value.length },
      { rotulo: 'Em andamento', valor: contarStatusFiltradas('EmAndamento') },
      { rotulo: 'Agendadas', valor: contarStatusFiltradas('Agendada') },
      { rotulo: 'Concluídas', valor: contarStatusFiltradas('Concluida') },
      { rotulo: 'Equipes cadastradas', valor: equipes.value.length }
    ],
    secoes: [
      {
        titulo: 'Programação de instalações',
        colunas: ['Identificação', 'Data', 'Horário', 'Obra', 'Cliente', 'Região', 'Equipe', 'Integrantes', 'Status', 'Observação'],
        linhas: linhasInstalacoes
      },
      {
        titulo: 'Equipes de instalação',
        colunas: ['Identificação', 'Equipe', 'Integrantes', 'Status'],
        linhas: linhasEquipes
      }
    ]
  });
}
async function carregarDados() {
  loading.value = true; erro.value = '';
  try {
    const [instRes, obrasRes, equipesRes, funcsRes] = await Promise.all([
      api.get('/Instalacao'), api.get('/Obra'), api.get('/EquipeInstalacao'), api.get('/Funcionario', { params: { pagina: 1, quantidade: 100 } })
    ]);
    instalacoes.value = Array.isArray(instRes.data) ? instRes.data : [];
    obras.value = Array.isArray(obrasRes.data) ? obrasRes.data : [];
    equipes.value = Array.isArray(equipesRes.data) ? equipesRes.data : [];
    funcionarios.value = funcsRes.data?.funcionarios || [];
  } catch (error) { erro.value = mensagemErro(error, 'Não foi possível carregar as informações de campo.'); }
  finally { loading.value = false; }
}
async function abrirModalInstalacao() {
  await carregarDados();
  novaInstalacao.obraId = obrasDisponiveis.value[0]?.id || 0;
  novaInstalacao.equipeInstalacaoId = equipesAtivas.value[0]?.id || 0;
  modalInstalacao.value = true;
}
async function salvarInstalacao() {
  if (novaInstalacao.horaFim <= novaInstalacao.horaInicio) { alert('O horário final deve ser posterior ao horário inicial.'); return; }
  salvando.value = true;
  try {
    await api.post('/Instalacao', {
      obraId: novaInstalacao.obraId,
      equipeInstalacaoId: novaInstalacao.equipeInstalacaoId,
      dataInstalacao: `${novaInstalacao.dataInstalacao}T00:00:00`,
      horaInicio: `${novaInstalacao.horaInicio}:00`,
      horaFim: `${novaInstalacao.horaFim}:00`,
      observacao: novaInstalacao.observacao || null
    });
    modalInstalacao.value = false;
    Object.assign(novaInstalacao, { obraId: obrasDisponiveis.value[0]?.id || 0, equipeInstalacaoId: equipesAtivas.value[0]?.id || 0, dataInstalacao: '', horaInicio: '08:00', horaFim: '12:00', observacao: '' });
    await carregarDados();
  } catch (error) { alert(mensagemErro(error, 'Erro ao agendar instalação.')); }
  finally { salvando.value = false; }
}
async function alterarStatus(instalacao, status) {
  try { await api.patch(`/Instalacao/${instalacao.id}/status`, { status }); await carregarDados(); }
  catch (error) { alert(mensagemErro(error, 'Não foi possível atualizar a instalação.')); }
}
function abrirModalEquipe() { novaEquipe.nome = ''; novaEquipe.funcionariosIds = []; modalEquipe.value = true; }
async function salvarEquipe() {
  salvando.value = true;
  try {
    await api.post('/EquipeInstalacao', { nome: novaEquipe.nome, funcionariosIds: novaEquipe.funcionariosIds });
    modalEquipe.value = false; await carregarDados();
  } catch (error) { alert(mensagemErro(error, 'Erro ao cadastrar equipe.')); }
  finally { salvando.value = false; }
}
onMounted(carregarDados);
</script>
