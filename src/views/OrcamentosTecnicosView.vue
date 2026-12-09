<template>
  <section class="content budgets-page">
    <FluxoProcesso atual="orcamentos" />
    <div class="page-header-row">
      <div class="page-heading">
        <span class="breadcrumb">COMERCIAL E ENGENHARIA</span>
        <h1>Orçamentos Técnicos</h1>
        <p>Gerencie propostas, conferências técnicas, descontos e aprovações.</p>
      </div>
      <div class="header-actions">
        <button class="btn-export" type="button" :disabled="exportando" @click="exportar">{{ exportando ? 'Exportando...' : '⇩ Exportar CSV' }}</button>
        <button v-if="podeConfigurarDesconto" class="btn-export" type="button" @click="abrirConfigDesconto">⚙ Teto de desconto</button>
        <button class="btn-primary" type="button" @click="abrirNovoOrcamento">+ Novo orçamento</button>
      </div>
    </div>

    <div class="kpi-grid-4">
      <article class="kpi-card compact"><span class="kpi-label">ORÇAMENTOS CADASTRADOS</span><strong class="kpi-value">{{ orcamentos.length }}</strong><span class="kpi-sub">Total de propostas</span></article>
      <article class="kpi-card compact"><span class="kpi-label">EM ANÁLISE</span><strong class="kpi-value">{{ contarStatus('EmAnalise') }}</strong><span class="kpi-sub">Aguardando conferência</span></article>
      <article class="kpi-card compact"><span class="kpi-label">APROVADOS</span><strong class="kpi-value">{{ contarStatus('Aprovado') }}</strong><span class="kpi-sub">Checklist validado</span></article>
      <article class="kpi-card compact"><span class="kpi-label">REPROVADOS</span><strong class="kpi-value">{{ contarStatus('Reprovado') }}</strong><span class="kpi-sub">Não aprovados</span></article>
    </div>

    <div class="budget-info-row">
      <span><i class="dot-green"></i> Teto comercial de desconto: <b>{{ formatarPercentual(tetoDesconto) }}</b></span>
      <span>Os orçamentos aprovados ficam bloqueados para edição.</span>
    </div>

    <div class="filter-bar-standalone budget-filters">
      <div class="search-box"><span>🔍</span><input v-model="busca" type="search" placeholder="Buscar por número, cliente, obra ou projeto..." /></div>
      <select v-model="filtroStatus" class="filter-select">
        <option value="">Todos os status</option>
        <option value="EmAnalise">Em análise</option>
        <option value="Aprovado">Aprovados</option>
        <option value="Reprovado">Reprovados</option>
      </select>
    </div>

    <section class="list-panel budget-list-panel">
      <div class="panel-heading"><h2><span>📐</span> Carteira de orçamentos</h2><small><i></i> {{ orcamentosFiltrados.length }} registros</small></div>
      <div v-if="loading" class="empty-state">Carregando orçamentos técnicos...</div>
      <div v-else-if="erro" class="empty-state budget-error">{{ erro }}</div>
      <div v-else-if="!orcamentosFiltrados.length" class="empty-state">Nenhum orçamento corresponde aos filtros.</div>
      <div v-else class="table-wrap">
        <table>
          <thead><tr><th>NÚMERO / PROJETO</th><th>CLIENTE / OBRA</th><th>VALOR / DESCONTO</th><th>CHECKLIST TÉCNICO</th><th>ATUALIZAÇÃO</th><th>STATUS</th><th>AÇÕES</th></tr></thead>
          <tbody>
            <tr v-for="orcamento in orcamentosFiltrados" :key="orcamento.id">
              <td><b>{{ orcamento.numero }}</b><small>{{ orcamento.projeto }}</small></td>
              <td><b>{{ orcamento.nomeCliente }}</b><small>{{ orcamento.nomeObra }}</small></td>
              <td><b>{{ formatarMoeda(orcamento.valorTotal) }}</b><small>Desconto: {{ formatarPercentual(orcamento.descontoPercentual) }}</small></td>
              <td>
                <div class="checklist-cell"><b>{{ contarConferencias(orcamento) }}/5</b><span class="checklist-track"><i :style="{ width: `${contarConferencias(orcamento) * 20}%` }"></i></span></div>
                <small>{{ orcamento.checklistCompleto ? 'Completo' : 'Conferências pendentes' }}</small>
              </td>
              <td>{{ formatarData(orcamento.dataAtualizacao) }}</td>
              <td><em :class="classeStatus(orcamento.status)">{{ labelStatus(orcamento.status) }}</em></td>
              <td><div class="budget-actions">
                <button class="btn-export" type="button" @click="abrirEdicao(orcamento)">Ver / editar</button>
                <button v-if="orcamento.status === 'EmAnalise'" class="btn-mini-approve" type="button" :disabled="!orcamento.checklistCompleto" title="É necessário completar as cinco conferências" @click="aprovar(orcamento)">Aprovar</button>
                <button v-if="orcamento.status !== 'Aprovado' && orcamento.status !== 'Reprovado'" class="btn-mini-reject" type="button" @click="reprovar(orcamento)">Reprovar</button>
              </div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="panel-footer"><span class="footer-alert"><i class="dot-green"></i> Dados sincronizados com a API</span><span class="footer-link">{{ orcamentosFiltrados.length }} de {{ orcamentos.length }} orçamentos</span></div>
    </section>

    <div v-if="modalOrcamento" class="modal-backdrop" @click.self="fecharModalOrcamento">
      <section class="modal-card budget-modal">
        <div class="modal-header">
          <div><span class="budget-kicker">GESTÃO COMERCIAL</span><h3>{{ form.id ? `Orçamento ${form.numero}` : 'Novo orçamento técnico' }}</h3></div>
          <button class="modal-close" type="button" aria-label="Fechar" @click="fecharModalOrcamento">✕</button>
        </div>

        <form class="form-grid" @submit.prevent="salvarOrcamento">
          <div class="budget-form-grid">
            <div class="form-field"><label>Número do orçamento</label><input v-model.trim="form.numero" type="text" maxlength="50" required :disabled="form.status === 'Aprovado'" placeholder="Ex.: ORC-2026-001" /></div>
            <div class="form-field"><label>Projeto</label><input v-model.trim="form.projeto" type="text" maxlength="150" required :disabled="form.status === 'Aprovado'" placeholder="Descrição do projeto" /></div>
            <div class="form-field"><label>Cliente</label><select v-model.number="form.clienteId" required :disabled="form.status === 'Aprovado'" @change="form.obraId = 0"><option :value="0" disabled>Selecione um cliente</option><option v-for="cliente in clientes" :key="cliente.id" :value="cliente.id">{{ cliente.nome }}</option></select></div>
            <div class="form-field"><label>Obra</label><select v-model.number="form.obraId" required :disabled="form.status === 'Aprovado' || !obrasDoCliente.length"><option :value="0" disabled>Selecione uma obra</option><option v-for="obra in obrasDoCliente" :key="obra.id" :value="obra.id">{{ obra.nome }}</option></select></div>
            <div class="form-field"><label>Valor total (R$)</label><input v-model.number="form.valorTotal" type="number" min="0.01" step="0.01" required :disabled="form.status === 'Aprovado'" /></div>
            <div class="form-field"><label>Desconto (%)</label><input v-model.number="form.descontoPercentual" type="number" min="0" max="100" step="0.01" required :disabled="form.status === 'Aprovado'" /><small class="field-note">Limite configurado: {{ formatarPercentual(tetoDesconto) }}</small></div>
          </div>

          <div class="checklist-box">
            <div class="checklist-heading"><b>Checklist técnico</b><span>{{ contarConferencias(form) }}/5 conferências realizadas</span></div>
            <label><input v-model="form.conferenciaMedidas" type="checkbox" :disabled="form.status === 'Aprovado'" /> Conferência das medidas</label>
            <label><input v-model="form.conferenciaMateriais" type="checkbox" :disabled="form.status === 'Aprovado'" /> Conferência dos materiais</label>
            <label><input v-model="form.conferenciaProjeto" type="checkbox" :disabled="form.status === 'Aprovado'" /> Conferência do projeto</label>
            <label><input v-model="form.conferenciaValores" type="checkbox" :disabled="form.status === 'Aprovado'" /> Conferência dos valores</label>
            <label><input v-model="form.conferenciaPrazos" type="checkbox" :disabled="form.status === 'Aprovado'" /> Conferência dos prazos</label>
          </div>

          <p v-if="form.descontoPercentual > tetoDesconto" class="form-warning">O desconto ultrapassa o teto comercial. O orçamento não poderá ser salvo até ajustar o percentual ou o limite.</p>
          <p v-if="!clientes.length || !obras.length" class="form-hint">Para cadastrar um orçamento, é necessário ter clientes e obras cadastrados.</p>
          <div class="modal-actions"><button type="button" class="btn-export" @click="fecharModalOrcamento">{{ form.status === 'Aprovado' ? 'Fechar' : 'Cancelar' }}</button><button v-if="form.status !== 'Aprovado'" type="submit" class="btn-primary" :disabled="salvando || form.descontoPercentual > tetoDesconto || !clientes.length || !obrasDoCliente.length">{{ salvando ? 'Salvando...' : 'Salvar orçamento' }}</button></div>
        </form>
      </section>
    </div>

    <div v-if="modalDesconto" class="modal-backdrop" @click.self="modalDesconto = false">
      <section class="modal-card discount-modal">
        <div class="modal-header"><h3>Configurar teto de desconto</h3><button class="modal-close" type="button" @click="modalDesconto = false">✕</button></div>
        <form class="form-grid" @submit.prevent="salvarTetoDesconto">
          <div class="form-field"><label>Percentual máximo permitido</label><input v-model.number="novoTetoDesconto" type="number" min="0" max="100" step="0.01" required /></div>
          <p class="field-note">O limite será validado pela API ao cadastrar, editar ou aprovar um orçamento.</p>
          <div class="modal-actions"><button type="button" class="btn-export" @click="modalDesconto = false">Cancelar</button><button type="submit" class="btn-primary" :disabled="salvandoDesconto">{{ salvandoDesconto ? 'Salvando...' : 'Salvar limite' }}</button></div>
        </form>
      </section>
    </div>
  </section>
</template>

<script setup>
import FluxoProcesso from '../components/FluxoProcesso.vue';
import { computed, onMounted, reactive, ref } from 'vue';
import api, { mensagemErro } from '../services/api';
import { ehAdmin, obterUsuarioAtual } from '../services/permissoes';

const usuario = obterUsuarioAtual();
const podeConfigurarDesconto = ehAdmin(usuario) || usuario.cargo === 'Administrativo';
const orcamentos = ref([]);
const clientes = ref([]);
const obras = ref([]);
const loading = ref(false);
const salvando = ref(false);
const exportando = ref(false);
const erro = ref('');
const busca = ref('');
const filtroStatus = ref('');
const tetoDesconto = ref(10);
const modalOrcamento = ref(false);
const modalDesconto = ref(false);
const salvandoDesconto = ref(false);
const novoTetoDesconto = ref(10);

function formularioVazio() {
  return {
    id: null, status: 'EmAnalise', numero: '', clienteId: 0, obraId: 0, projeto: '', valorTotal: 0,
    descontoPercentual: 0, conferenciaMedidas: false, conferenciaMateriais: false,
    conferenciaProjeto: false, conferenciaValores: false, conferenciaPrazos: false
  };
}
const form = reactive(formularioVazio());

const obrasDoCliente = computed(() => obras.value.filter((obra) => Number(obra.clienteId) === Number(form.clienteId)));
const orcamentosFiltrados = computed(() => {
  const termo = busca.value.trim().toLocaleLowerCase('pt-BR');
  return orcamentos.value.filter((item) => {
    const texto = `${item.numero || ''} ${item.nomeCliente || ''} ${item.nomeObra || ''} ${item.projeto || ''}`.toLocaleLowerCase('pt-BR');
    return (!termo || texto.includes(termo)) && (!filtroStatus.value || item.status === filtroStatus.value);
  });
});

function contarStatus(status) { return orcamentos.value.filter((item) => item.status === status).length; }
function contarConferencias(item) {
  return ['conferenciaMedidas', 'conferenciaMateriais', 'conferenciaProjeto', 'conferenciaValores', 'conferenciaPrazos'].filter((campo) => item[campo] === true).length;
}
function formatarMoeda(valor) { return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
function formatarPercentual(valor) { return `${Number(valor || 0).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}%`; }
function formatarData(valor) {
  if (!valor) return '—';
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? '—' : data.toLocaleDateString('pt-BR');
}
function labelStatus(status) { return ({ EmAnalise: 'Em análise', Aprovado: 'Aprovado', Reprovado: 'Reprovado' })[status] || status || '—'; }
function classeStatus(status) { return status === 'Aprovado' ? 'done' : status === 'Reprovado' ? 'late' : 'wait'; }

async function carregarDados() {
  loading.value = true;
  erro.value = '';
  const resultados = await Promise.allSettled([
    api.get('/OrcamentoTecnico'),
    api.get('/Cliente'),
    api.get('/Obra'),
    api.get('/OrcamentoTecnico/configuracao/desconto')
  ]);

  if (resultados[0].status === 'fulfilled') orcamentos.value = Array.isArray(resultados[0].value.data) ? resultados[0].value.data : [];
  else { orcamentos.value = []; erro.value = mensagemErro(resultados[0].reason, 'Não foi possível carregar os orçamentos técnicos.'); }

  if (resultados[1].status === 'fulfilled') clientes.value = Array.isArray(resultados[1].value.data) ? resultados[1].value.data : [];
  if (resultados[2].status === 'fulfilled') obras.value = Array.isArray(resultados[2].value.data) ? resultados[2].value.data : [];
  if (resultados[3].status === 'fulfilled') tetoDesconto.value = Number(resultados[3].value.data?.tetoDescontoPercentual ?? resultados[3].value.data?.TetoDescontoPercentual ?? 10);

  if (!erro.value && (resultados[1].status === 'rejected' || resultados[2].status === 'rejected')) {
    erro.value = 'Os orçamentos foram consultados, mas não foi possível carregar clientes ou obras para edição.';
  }
  loading.value = false;
}

function abrirNovoOrcamento() {
  Object.assign(form, formularioVazio());
  form.clienteId = clientes.value[0]?.id || 0;
  form.obraId = obras.value.find((obra) => Number(obra.clienteId) === Number(form.clienteId))?.id || 0;
  modalOrcamento.value = true;
}

function abrirEdicao(item) {
  Object.assign(form, {
    id: item.id,
    status: item.status || 'EmAnalise',
    numero: item.numero || '',
    clienteId: item.clienteId || 0,
    obraId: item.obraId || 0,
    projeto: item.projeto || '',
    valorTotal: Number(item.valorTotal || 0),
    descontoPercentual: Number(item.descontoPercentual || 0),
    conferenciaMedidas: item.conferenciaMedidas === true,
    conferenciaMateriais: item.conferenciaMateriais === true,
    conferenciaProjeto: item.conferenciaProjeto === true,
    conferenciaValores: item.conferenciaValores === true,
    conferenciaPrazos: item.conferenciaPrazos === true
  });
  modalOrcamento.value = true;
}

function fecharModalOrcamento() {
  modalOrcamento.value = false;
  Object.assign(form, formularioVazio());
}

async function salvarOrcamento() {
  if (!form.clienteId || !form.obraId) { alert('Selecione o cliente e a obra do orçamento.'); return; }
  if (form.descontoPercentual > tetoDesconto.value) { alert('O desconto ultrapassa o teto comercial configurado.'); return; }
  salvando.value = true;
  const payload = {
    numero: form.numero,
    clienteId: Number(form.clienteId),
    obraId: Number(form.obraId),
    projeto: form.projeto,
    valorTotal: Number(form.valorTotal),
    descontoPercentual: Number(form.descontoPercentual),
    conferenciaMedidas: form.conferenciaMedidas,
    conferenciaMateriais: form.conferenciaMateriais,
    conferenciaProjeto: form.conferenciaProjeto,
    conferenciaValores: form.conferenciaValores,
    conferenciaPrazos: form.conferenciaPrazos
  };
  try {
    if (form.id) await api.put(`/OrcamentoTecnico/${form.id}`, payload);
    else await api.post('/OrcamentoTecnico', payload);
    fecharModalOrcamento();
    await carregarDados();
  } catch (error) {
    alert(mensagemErro(error, 'Não foi possível salvar o orçamento técnico.'));
  } finally {
    salvando.value = false;
  }
}

async function aprovar(item) {
  if (!item.checklistCompleto) { alert('Complete todas as cinco conferências técnicas antes de aprovar.'); return; }
  if (!window.confirm(`Confirmar a aprovação do orçamento ${item.numero}?`)) return;
  try { await api.post(`/OrcamentoTecnico/${item.id}/aprovar`); await carregarDados(); }
  catch (error) { alert(mensagemErro(error, 'Não foi possível aprovar o orçamento.')); }
}

async function reprovar(item) {
  if (!window.confirm(`Deseja realmente reprovar o orçamento ${item.numero}?`)) return;
  try { await api.post(`/OrcamentoTecnico/${item.id}/reprovar`); await carregarDados(); }
  catch (error) { alert(mensagemErro(error, 'Não foi possível reprovar o orçamento.')); }
}

function abrirConfigDesconto() {
  novoTetoDesconto.value = tetoDesconto.value;
  modalDesconto.value = true;
}

async function salvarTetoDesconto() {
  if (novoTetoDesconto.value < 0 || novoTetoDesconto.value > 100) { alert('Informe um percentual entre 0 e 100.'); return; }
  salvandoDesconto.value = true;
  try {
    await api.put('/OrcamentoTecnico/configuracao/desconto', { tetoDescontoPercentual: Number(novoTetoDesconto.value) });
    tetoDesconto.value = Number(novoTetoDesconto.value);
    modalDesconto.value = false;
  } catch (error) {
    alert(mensagemErro(error, 'Não foi possível atualizar o teto de desconto.'));
  } finally { salvandoDesconto.value = false; }
}

async function exportar() {
  exportando.value = true;
  try {
    const resposta = await api.get('/OrcamentoTecnico/exportar', { responseType: 'blob' });
    const url = URL.createObjectURL(resposta.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'relatorio-orcamentos.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  } catch (error) {
    alert(mensagemErro(error, 'Não foi possível exportar os orçamentos.'));
  } finally { exportando.value = false; }
}

onMounted(carregarDados);
</script>

<style scoped>
.budgets-page { gap: 0; }
.budget-info-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 0 2px 14px; color: var(--muted); font-size: 12px; }
.budget-info-row > span:first-child { display: inline-flex; align-items: center; gap: 8px; }
.budget-info-row b { color: #dbeafe; }
.budget-filters { margin-bottom: 18px; }
.budget-filters .search-box { flex: 1 1 300px; }
.budget-list-panel { min-height: 250px; }
.budget-error { color: #fca5a5; }
.checklist-cell { display: flex; align-items: center; gap: 8px; min-width: 105px; }
.checklist-cell > b { font-size: 12px; }
.checklist-track { width: 55px; height: 5px; border-radius: 20px; background: rgba(148,163,184,.18); overflow: hidden; }
.checklist-track i { display: block; height: 100%; background: #59ced8; border-radius: inherit; }
.budget-actions { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; min-width: 190px; }
.budget-actions button { min-height: 29px; padding: 0 8px; font-size: 10px; }
.btn-mini-approve, .btn-mini-reject { border: 1px solid rgba(69,90,120,.55); border-radius: 7px; cursor: pointer; color: #dce8ff; background: rgba(16,185,129,.13); }
.btn-mini-approve:disabled { opacity: .4; cursor: not-allowed; }
.btn-mini-reject { background: rgba(239,68,68,.1); }
.budget-modal { max-width: 700px; max-height: 92vh; overflow-y: auto; }
.discount-modal { max-width: 450px; }
.budget-kicker { color: var(--cyan); font-size: 10px; font-weight: 800; letter-spacing: .8px; }
.budget-form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.field-note { color: var(--muted); font-size: 10px; }
.checklist-box { border: 1px solid rgba(69,90,120,.42); border-radius: 10px; padding: 14px; display: grid; gap: 10px; }
.checklist-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 2px; }
.checklist-heading b { font-size: 13px; }
.checklist-heading span { font-size: 11px; color: var(--muted); }
.checklist-box label { display: flex; align-items: center; gap: 9px; color: #dbeafe; font-size: 12px; }
.checklist-box input { accent-color: #0d6fe8; }
.form-warning { color: #fbbf24; font-size: 12px; line-height: 1.5; }
@media (max-width: 680px) {
  .budget-form-grid { grid-template-columns: 1fr; }
  .budget-modal { max-height: 95vh; padding: 18px; }
  .checklist-heading { align-items: flex-start; flex-direction: column; }
}
</style>
