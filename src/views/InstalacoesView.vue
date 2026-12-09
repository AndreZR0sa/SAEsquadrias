<template>
  <section class="content">
    <FluxoProcesso atual="instalacoes" dica="Para criar uma instalação, a obra precisa ter um orçamento técnico e já deve existir uma equipe de campo com pelo menos 2 montantes." />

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
        <div v-else class="table-wrap"><table><thead><tr><th>DATA</th><th>OBRA / CLIENTE</th><th>EQUIPE / HORÁRIO</th><th>ORÇAMENTO</th><th>STATUS</th><th>AÇÃO</th></tr></thead><tbody>
          <tr v-for="inst in instalacoesFiltradas" :key="inst.id">
            <td><span class="date-badge"><small>{{ diaSemana(inst.dataInstalacao) }}</small><b>{{ diaNumero(inst.dataInstalacao) }}</b></span></td>
            <td><b>{{ inst.nomeCliente }}</b><small>{{ inst.nomeObra }} · {{ inst.regiao }}</small></td>
            <td><b>{{ inst.nomeEquipe }} · {{ formatarHora(inst.horaInicio) }}–{{ formatarHora(inst.horaFim) }}</b><small>{{ (inst.integrantes || []).join(', ') }}</small></td>
            <td><template v-if="orcamentoDaInstalacao(inst)"><b>{{ orcamentoDaInstalacao(inst).numero }}</b><small>{{ labelOrcamento(orcamentoDaInstalacao(inst).status) }}</small></template><em v-else class="late">Sem orçamento</em></td>
            <td><em :class="statusClass(inst.status)">{{ statusLabel(inst.status) }}</em></td>
            <td><div class="row-actions">
              <button class="btn-export" type="button" @click="abrirDetalhes(inst)">Ver peças</button>
              <button v-if="inst.status === 'Agendada'" class="btn-export" type="button" @click="solicitarStatus(inst, 'EmAndamento')">Iniciar</button>
              <button v-if="inst.status === 'EmAndamento'" class="btn-export" type="button" @click="solicitarStatus(inst, 'Concluida')">Concluir</button>
              <button v-if="!['Concluida', 'Cancelada'].includes(inst.status)" class="btn-export" type="button" @click="solicitarStatus(inst, 'Cancelada')">Cancelar</button>
            </div></td>
          </tr>
        </tbody></table></div>
        <div class="panel-footer"><span>Mostrando {{ instalacoesFiltradas.length }} instalações</span><span class="footer-link">Atualização pela API</span></div>
      </section>
      <div class="side-column">
        <section class="list-panel teams-panel"><div class="panel-heading"><h2>Equipes de campo</h2><small>{{ equipes.length }} equipes</small></div>
          <div v-if="equipes.length === 0" class="empty-state">Nenhuma equipe cadastrada.</div>
          <div v-else class="teams-list"><div v-for="(equipe, index) in equipes" :key="equipe.id" class="team-item"><span class="team-badge">{{ String.fromCharCode(65 + (index % 26)) }}</span><div class="team-info"><b>{{ equipe.nome }}</b><small>{{ (equipe.integrantes || []).join(', ') || 'Sem integrantes' }}</small></div><em :class="equipe.status === 'Ativa' ? 'done' : 'wait'">{{ equipe.status }}</em></div></div>
          <div class="panel-footer"><span class="footer-alert"><i class="dot-green"></i> Equipes cadastradas na API</span></div>
        </section>
      </div>
    </div>

    <!-- Nova instalação -->
    <div v-if="modalInstalacao" class="modal-backdrop" @click.self="modalInstalacao = false"><div class="modal-card detail-modal"><div class="modal-header"><h3>Agendar Instalação</h3><button class="modal-close" type="button" @click="modalInstalacao = false">✕</button></div><form class="form-grid" @submit.prevent="salvarInstalacao">
      <div class="form-field"><label>Obra (somente obras com orçamento técnico)</label><select v-model.number="novaInstalacao.obraId" required><option :value="0" disabled>Selecione uma obra...</option><option v-for="obra in obrasLiberadas" :key="obra.id" :value="obra.id">{{ obra.nome }} · {{ obra.nomeCliente }}</option></select></div>
      <p v-if="!orcamentosVerificados" class="warn-box">Não foi possível consultar os orçamentos técnicos, por isso não é possível confirmar se a obra possui orçamento. Atualize a página ou solicite acesso à Administração.</p>
      <p v-else-if="obrasSemOrcamento.length" class="warn-box">{{ obrasSemOrcamento.length }} obra(s) ativa(s) ainda não possuem orçamento técnico e não aparecem na lista: {{ obrasSemOrcamento.map((o) => o.nome).join(', ') }}. <router-link to="/orcamentos">Criar orçamento técnico</router-link></p>
      <div class="form-field"><label>Equipe de campo</label><select v-model.number="novaInstalacao.equipeInstalacaoId" required><option :value="0" disabled>Selecione uma equipe...</option><option v-for="equipe in equipesAtivas" :key="equipe.id" :value="equipe.id">{{ equipe.nome }}</option></select></div>
      <div class="form-grid-2">
        <div class="form-field"><label>Data</label><input v-model="novaInstalacao.dataInstalacao" type="date" :min="hoje" :max="dataLimite" required /></div>
        <div class="form-field"><label>Horário de início</label><input v-model="novaInstalacao.horaInicio" type="time" required /></div>
        <div class="form-field"><label>Horário de término</label><input v-model="novaInstalacao.horaFim" type="time" required /></div>
      </div>
      <div class="form-field"><label>Observação</label><textarea v-model.trim="novaInstalacao.observacao" rows="3" placeholder="Detalhes do serviço (opcional)"></textarea></div>
      <div v-if="novaInstalacao.obraId" class="form-field"><label>Peças da obra selecionada</label><PecasResumo :pecas="pecasDaObraSelecionada" :carregando="carregando" /></div>
      <p v-if="!obrasDisponiveis.length" class="form-hint">Cadastre uma obra ativa antes de agendar uma instalação.</p><p v-if="!equipesAtivas.length" class="form-hint">Cadastre uma equipe de campo antes de agendar.</p>
      <p v-if="erroForm" class="form-error">{{ erroForm }}</p>
      <div class="modal-actions"><button type="button" class="btn-export" @click="modalInstalacao = false">Cancelar</button><button type="submit" class="btn-primary" :disabled="salvando || !obrasLiberadas.length || !equipesAtivas.length">{{ salvando ? 'Agendando...' : 'Confirmar Agendamento' }}</button></div>
    </form></div></div>

    <!-- Nova equipe -->
    <div v-if="modalEquipe" class="modal-backdrop" @click.self="modalEquipe = false"><div class="modal-card"><div class="modal-header"><h3>Nova Equipe de Campo</h3><button class="modal-close" type="button" @click="modalEquipe = false">✕</button></div><form class="form-grid" @submit.prevent="salvarEquipe">
      <div class="form-field"><label>Nome da equipe</label><input v-model.trim="novaEquipe.nome" type="text" required /></div>
      <div class="form-field"><label>Funcionários integrantes (apenas Montantes — mínimo {{ MINIMO_INTEGRANTES }})</label>
        <div class="team-filters">
          <div class="search-box"><span>🔍</span><input v-model="buscaFuncionario" type="text" placeholder="Filtrar por nome ou matrícula..." /></div>
          <select v-model="filtroEquipeFuncionario" class="filter-select" aria-label="Filtrar pela equipe do funcionário"><option value="">Todas as áreas</option><option v-for="area in areasMontantes" :key="area" :value="area">{{ area }}</option></select>
        </div>
        <div class="employee-check-list"><label v-for="func in montantesFiltrados" :key="func.id"><input v-model="novaEquipe.funcionariosIds" type="checkbox" :value="func.id" /> <span>{{ func.nome }} <small>· {{ func.matricula }} · {{ func.equipe }}</small></span></label><small v-if="!montantesFiltrados.length">Nenhum montante encontrado com esse filtro.</small></div>
        <span class="team-counter" :class="novaEquipe.funcionariosIds.length >= MINIMO_INTEGRANTES ? 'ok' : 'warn'">{{ novaEquipe.funcionariosIds.length }} selecionado(s) · mínimo {{ MINIMO_INTEGRANTES }}</span>
      </div>
      <p v-if="montantesAtivos.length < MINIMO_INTEGRANTES" class="form-hint">É necessário ter pelo menos {{ MINIMO_INTEGRANTES }} funcionários ativos com cargo Montante. <router-link to="/funcionarios">Cadastrar funcionários</router-link></p>
      <p v-if="erroForm" class="form-error">{{ erroForm }}</p>
      <div class="modal-actions"><button type="button" class="btn-export" @click="modalEquipe = false">Cancelar</button><button type="submit" class="btn-primary" :disabled="salvando || novaEquipe.funcionariosIds.length < MINIMO_INTEGRANTES">{{ salvando ? 'Salvando...' : 'Criar Equipe' }}</button></div>
    </form></div></div>

    <!-- Detalhes / peças da instalação -->
    <div v-if="detalhe" class="modal-backdrop" @click.self="detalhe = null"><div class="modal-card detail-modal">
      <div class="modal-header"><h3>Instalação · {{ detalhe.nomeObra }}</h3><button class="modal-close" type="button" @click="detalhe = null">✕</button></div>
      <div class="detail-meta"><span><b>Cliente:</b> {{ detalhe.nomeCliente }}</span><span><b>Equipe:</b> {{ detalhe.nomeEquipe }}</span><span><b>Data:</b> {{ formatarDataDocumento(detalhe.dataInstalacao) }} · {{ formatarHora(detalhe.horaInicio) }}–{{ formatarHora(detalhe.horaFim) }}</span><span><b>Status:</b> {{ statusLabel(detalhe.status) }}</span><span><b>Orçamento:</b> {{ orcamentoDaInstalacao(detalhe)?.numero || 'não encontrado' }}</span></div>
      <div v-if="detalhe.observacao" class="detail-meta"><span><b>Observação:</b> {{ detalhe.observacao }}</span></div>
      <div class="detail-section-title">Peças da obra</div>
      <PecasResumo :pecas="pecasDaInstalacao" :carregando="carregando" />
      <div class="modal-actions"><button type="button" class="btn-export" @click="detalhe = null">Fechar</button></div>
    </div></div>

    <ConfirmDialog
      :aberto="!!confirmacao"
      :titulo="confirmacao ? (confirmacao.status === 'Concluida' ? 'Concluir instalação?' : 'Cancelar instalação?') : ''"
      :mensagem="mensagemConfirmacao"
      :confirmar-texto="confirmacao?.status === 'Concluida' ? 'Sim, concluir' : 'Sim, cancelar instalação'"
      perigo
      @confirmar="confirmarStatus"
      @cancelar="confirmacao = null"
    />
  </section>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import api, { mensagemErro } from '../services/api';
import { abrirDocumento } from '../services/documentos';
import { hojeISO, dataMaximaISO, horaAtualHHMM, validarDataNaoPassada } from '../services/datas';
import { mesclarPeca, formatarMedidas, descricaoMaterial } from '../services/pecasExtras';
import FluxoProcesso from '../components/FluxoProcesso.vue';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import PecasResumo from '../components/PecasResumo.vue';

const MINIMO_INTEGRANTES = 2;
// Altere para true caso a regra passe a exigir orçamento APROVADO (hoje basta existir um não reprovado).
const EXIGIR_ORCAMENTO_APROVADO = false;

const instalacoes = ref([]); const obras = ref([]); const equipes = ref([]); const funcionarios = ref([]); const orcamentos = ref([]); const pecas = ref([]);
const orcamentosVerificados = ref(true);
const loading = ref(false); const carregando = ref(false); const salvando = ref(false); const modalInstalacao = ref(false); const modalEquipe = ref(false); const busca = ref(''); const filtroStatus = ref(''); const erro = ref(''); const erroForm = ref('');
const buscaFuncionario = ref(''); const filtroEquipeFuncionario = ref('');
const detalhe = ref(null); const confirmacao = ref(null);
const hoje = hojeISO(); const dataLimite = dataMaximaISO();
const novaInstalacao = reactive({ obraId: 0, equipeInstalacaoId: 0, dataInstalacao: '', horaInicio: '08:00', horaFim: '12:00', observacao: '' });
const novaEquipe = reactive({ nome: '', funcionariosIds: [] });

const equipesAtivas = computed(() => equipes.value.filter((e) => e.status === 'Ativa'));
const montantesAtivos = computed(() => funcionarios.value.filter((f) => f.status === 'Ativo' && f.cargo === 'Montante'));
const areasMontantes = computed(() => [...new Set(montantesAtivos.value.map((f) => f.equipe).filter(Boolean))].sort());
const montantesFiltrados = computed(() => {
  const termo = buscaFuncionario.value.trim().toLocaleLowerCase('pt-BR');
  return montantesAtivos.value.filter((f) => {
    const texto = `${f.nome || ''} ${f.matricula || ''}`.toLocaleLowerCase('pt-BR');
    return (!termo || texto.includes(termo)) && (!filtroEquipeFuncionario.value || f.equipe === filtroEquipeFuncionario.value);
  });
});
const obrasDisponiveis = computed(() => obras.value.filter((o) => !['Concluida', 'Cancelada'].includes(o.status)));

function orcamentoValido(o) { return EXIGIR_ORCAMENTO_APROVADO ? o.status === 'Aprovado' : o.status !== 'Reprovado'; }
function orcamentoDaObra(obraId) {
  const lista = orcamentos.value.filter((o) => Number(o.obraId) === Number(obraId));
  return lista.find(orcamentoValido) || null;
}
function temOrcamento(obraId) { return orcamentosVerificados.value && !!orcamentoDaObra(obraId); }
function obraDaInstalacao(inst) { return inst.obraId ?? obras.value.find((o) => o.nome === inst.nomeObra && o.nomeCliente === inst.nomeCliente)?.id; }
function orcamentoDaInstalacao(inst) {
  const id = obraDaInstalacao(inst);
  if (id === undefined) return null;
  return orcamentoDaObra(id) || orcamentos.value.find((o) => Number(o.obraId) === Number(id)) || null;
}
const obrasLiberadas = computed(() => obrasDisponiveis.value.filter((o) => temOrcamento(o.id)));
const obrasSemOrcamento = computed(() => obrasDisponiveis.value.filter((o) => !temOrcamento(o.id)));

const pecasDaObraSelecionada = computed(() => pecas.value.filter((p) => p.obraId === novaInstalacao.obraId));
const pecasDaInstalacao = computed(() => detalhe.value ? pecas.value.filter((p) => p.obraId === obraDaInstalacao(detalhe.value)) : []);

const instalacoesFiltradas = computed(() => instalacoes.value.filter((i) => {
  const termo = busca.value.trim().toLocaleLowerCase('pt-BR');
  const texto = `${i.nomeObra || ''} ${i.nomeCliente || ''} ${i.nomeEquipe || ''}`.toLocaleLowerCase('pt-BR');
  return (!termo || texto.includes(termo)) && (!filtroStatus.value || i.status === filtroStatus.value);
}));
const mensagemConfirmacao = computed(() => {
  if (!confirmacao.value) return '';
  const { inst, status } = confirmacao.value;
  if (status === 'Concluida') return `Marcar a instalação da obra “${inst.nomeObra}” (equipe ${inst.nomeEquipe}) como concluída? Essa ação não poderá ser desfeita.`;
  if (status === 'Cancelada') return `Cancelar a instalação da obra “${inst.nomeObra}” (equipe ${inst.nomeEquipe})? Essa ação não poderá ser desfeita.`;
  return '';
});

function contarStatus(status) { return instalacoes.value.filter((i) => i.status === status).length; }
function diaSemana(date) { if (!date) return '—'; const d = new Date(date); return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '').toUpperCase(); }
function diaNumero(date) { if (!date) return '--'; const d = new Date(date); return Number.isNaN(d.getTime()) ? '--' : String(d.getDate()).padStart(2, '0'); }
function formatarHora(time) { return String(time || '').slice(0, 5) || '--:--'; }
function statusLabel(status) { return ({ Agendada: 'Agendada', EmAndamento: 'Em andamento', Concluida: 'Concluída', Cancelada: 'Cancelada' })[status] || status; }
function labelOrcamento(status) { return ({ EmAnalise: 'Em análise', Aprovado: 'Aprovado', Reprovado: 'Reprovado' })[status] || status || '—'; }
function statusClass(status) { if (status === 'Concluida') return 'done'; if (status === 'Cancelada') return 'late'; if (status === 'Agendada') return 'wait'; return ''; }
function formatarDataDocumento(valor) {
  if (!valor) return '—';
  const texto = String(valor);
  const partes = texto.slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (partes) return `${partes[3]}/${partes[2]}/${partes[1]}`;
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? '—' : data.toLocaleDateString('pt-BR');
}
function contarStatusFiltradas(status) { return instalacoesFiltradas.value.filter((inst) => inst.status === status).length; }
function gerarDocumento() {
  const linhasInstalacoes = instalacoesFiltradas.value.map((inst) => [
    `#${inst.id}`, formatarDataDocumento(inst.dataInstalacao), `${formatarHora(inst.horaInicio)}–${formatarHora(inst.horaFim)}`,
    inst.nomeObra || '—', inst.nomeCliente || '—', inst.regiao || '—', inst.nomeEquipe || '—',
    (inst.integrantes || []).join(', ') || 'Sem integrantes', orcamentoDaInstalacao(inst)?.numero || 'Sem orçamento', statusLabel(inst.status), inst.observacao || '—'
  ]);
  const linhasEquipes = equipes.value.map((equipe) => [`#${equipe.id}`, equipe.nome, (equipe.integrantes || []).join(', ') || 'Sem integrantes', equipe.status || '—']);
  const idsObras = new Set(instalacoesFiltradas.value.map(obraDaInstalacao));
  const linhasPecas = pecas.value.filter((p) => idsObras.has(p.obraId)).map((p) => [
    `#${p.id}`, p.descricao || '—', obras.value.find((o) => o.id === p.obraId)?.nome || `Obra #${p.obraId}`, formatarMedidas(p), descricaoMaterial(p), Number(p.quantidade || 0), p.status || '—'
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
      { titulo: 'Programação de instalações', colunas: ['Identificação', 'Data', 'Horário', 'Obra', 'Cliente', 'Região', 'Equipe', 'Integrantes', 'Orçamento', 'Status', 'Observação'], linhas: linhasInstalacoes },
      { titulo: 'Peças das obras programadas', colunas: ['Identificação', 'Nome', 'Obra', 'Medidas (L × A)', 'Material / cor', 'Quantidade', 'Status'], linhas: linhasPecas },
      { titulo: 'Equipes de campo', colunas: ['Identificação', 'Equipe', 'Integrantes', 'Status'], linhas: linhasEquipes }
    ]
  });
}

async function carregarDados() {
  loading.value = true; carregando.value = true; erro.value = '';
  try {
    const [instRes, obrasRes, equipesRes, funcsRes, pecasRes, orcRes] = await Promise.allSettled([
      api.get('/Instalacao'), api.get('/Obra'), api.get('/EquipeInstalacao'), api.get('/Funcionario', { params: { pagina: 1, quantidade: 100 } }), api.get('/Peca'), api.get('/OrcamentoTecnico')
    ]);
    const obrigatorias = [instRes, obrasRes, equipesRes, funcsRes];
    const falha = obrigatorias.find((r) => r.status === 'rejected');
    if (falha) throw falha.reason;
    instalacoes.value = Array.isArray(instRes.value.data) ? instRes.value.data : [];
    obras.value = Array.isArray(obrasRes.value.data) ? obrasRes.value.data : [];
    equipes.value = Array.isArray(equipesRes.value.data) ? equipesRes.value.data : [];
    funcionarios.value = funcsRes.value.data?.funcionarios || [];
    pecas.value = pecasRes.status === 'fulfilled' && Array.isArray(pecasRes.value.data) ? pecasRes.value.data.map(mesclarPeca) : [];
    orcamentosVerificados.value = orcRes.status === 'fulfilled';
    orcamentos.value = orcRes.status === 'fulfilled' && Array.isArray(orcRes.value.data) ? orcRes.value.data : [];
  } catch (error) { erro.value = mensagemErro(error, 'Não foi possível carregar as informações de campo.'); }
  finally { loading.value = false; carregando.value = false; }
}

async function abrirModalInstalacao() {
  await carregarDados();
  erroForm.value = '';
  novaInstalacao.obraId = obrasLiberadas.value[0]?.id || 0;
  novaInstalacao.equipeInstalacaoId = equipesAtivas.value[0]?.id || 0;
  modalInstalacao.value = true;
}
function abrirDetalhes(inst) { detalhe.value = inst; }

async function salvarInstalacao() {
  erroForm.value = '';
  if (!temOrcamento(novaInstalacao.obraId)) { erroForm.value = 'Esta obra não possui orçamento técnico. Crie o orçamento técnico antes de agendar a instalação.'; return; }
  const erroData = validarDataNaoPassada(novaInstalacao.dataInstalacao, 'A data da instalação');
  if (erroData) { erroForm.value = erroData; return; }
  if (novaInstalacao.horaFim <= novaInstalacao.horaInicio) { erroForm.value = 'O horário final deve ser posterior ao horário inicial.'; return; }
  if (novaInstalacao.dataInstalacao === hojeISO() && novaInstalacao.horaInicio < horaAtualHHMM()) { erroForm.value = 'Para instalações de hoje, o horário de início não pode já ter passado.'; return; }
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
    Object.assign(novaInstalacao, { obraId: 0, equipeInstalacaoId: 0, dataInstalacao: '', horaInicio: '08:00', horaFim: '12:00', observacao: '' });
    await carregarDados();
  } catch (error) { erroForm.value = mensagemErro(error, 'Erro ao agendar instalação.'); }
  finally { salvando.value = false; }
}

// Concluir e cancelar pedem confirmação; concluir também exige orçamento técnico da obra.
function solicitarStatus(inst, status) {
  if (status === 'Concluida' && !temOrcamento(obraDaInstalacao(inst))) {
    alert('Esta obra não possui orçamento técnico. Crie o orçamento técnico antes de concluir a instalação.');
    return;
  }
  if (['Concluida', 'Cancelada'].includes(status)) { confirmacao.value = { inst, status }; return; }
  alterarStatus(inst, status);
}
async function confirmarStatus() {
  const { inst, status } = confirmacao.value;
  confirmacao.value = null;
  await alterarStatus(inst, status);
}
async function alterarStatus(instalacao, status) {
  try { await api.patch(`/Instalacao/${instalacao.id}/status`, { status }); await carregarDados(); }
  catch (error) { alert(mensagemErro(error, 'Não foi possível atualizar a instalação.')); }
}

function abrirModalEquipe() { novaEquipe.nome = ''; novaEquipe.funcionariosIds = []; buscaFuncionario.value = ''; filtroEquipeFuncionario.value = ''; erroForm.value = ''; modalEquipe.value = true; }
async function salvarEquipe() {
  if (novaEquipe.funcionariosIds.length < MINIMO_INTEGRANTES) { erroForm.value = `Selecione pelo menos ${MINIMO_INTEGRANTES} montantes para criar a equipe.`; return; }
  salvando.value = true; erroForm.value = '';
  try {
    await api.post('/EquipeInstalacao', { nome: novaEquipe.nome, funcionariosIds: novaEquipe.funcionariosIds });
    modalEquipe.value = false; await carregarDados();
  } catch (error) { erroForm.value = mensagemErro(error, 'Erro ao cadastrar equipe.'); }
  finally { salvando.value = false; }
}
onMounted(carregarDados);
</script>
