<template>
  <section class="content">
    <FluxoProcesso atual="obras" dica="A obra nasce de um cliente/construtora e de um vendedor. Depois dela, crie o orçamento técnico (obrigatório antes de qualquer instalação)." />
    <div class="page-header-row">
      <div class="page-heading">
        <span class="breadcrumb">OBRAS & PRODUÇÃO</span>
        <h1>Controle de Prazos & Fábrica</h1>
        <p>Gerencie obras, responsáveis, datas de início e previsões de conclusão.</p>
      </div>
      <div class="header-actions">
        <button class="btn-export" type="button" @click="gerarDocumento">⇩ Gerar documento</button>
        <button class="btn-export" @click="carregarObras">↻ Sincronizar</button>
        <button class="btn-primary" @click="abrirModal">+ Nova Obra</button>
      </div>
    </div>

    <div class="kpi-grid">
      <article class="kpi-card"><div class="kpi-icon blue">🏢</div><div class="kpi-data"><span class="kpi-label">TOTAL DE OBRAS</span><strong class="kpi-value">{{ obras.length }}</strong><span class="kpi-sub">Registros cadastrados</span></div></article>
      <article class="kpi-card"><div class="kpi-icon cyan">⚙</div><div class="kpi-data"><span class="kpi-label">EM PRODUÇÃO</span><strong class="kpi-value">{{ totalEmProducao }}</strong><span class="kpi-sub">Em execução</span></div></article>
      <article class="kpi-card"><div class="kpi-icon amber">⚠</div><div class="kpi-data"><span class="kpi-label">FORA DO PRAZO</span><strong class="kpi-value">{{ totalAtrasadas }}</strong><span class="kpi-sub">Previsão ultrapassada</span></div></article>
    </div>

    <section class="list-panel">
      <div class="panel-heading"><h2><span>▤</span> Obras & Prazos</h2><small><i></i> {{ obrasFiltradas.length }} obras</small></div>
      <div class="filter-bar">
        <div class="search-box"><span>🔍</span><input v-model="busca" type="text" placeholder="Buscar por obra, cliente ou endereço..." /></div>
        <select v-model="filtroStatus" class="filter-select">
          <option value="">Todos os status</option>
          <option value="Pendente">Pendente</option>
          <option value="EmProducao">Em produção</option>
          <option value="Concluida">Concluída</option>
          <option value="Cancelada">Cancelada</option>
        </select>
      </div>
      <div v-if="loading" class="empty-state">Carregando obras...</div>
      <div v-else-if="erro" class="empty-state">{{ erro }}</div>
      <div v-else-if="obrasFiltradas.length === 0" class="empty-state">Nenhuma obra encontrada.</div>
      <div v-else class="table-wrap">
        <table>
          <thead><tr><th>OBRA</th><th>CLIENTE / VENDEDOR</th><th>REGIÃO</th><th>INÍCIO</th><th>PREVISÃO</th><th>PEÇAS</th><th>STATUS</th><th>AÇÃO</th></tr></thead>
          <tbody>
            <tr v-for="obra in obrasFiltradas" :key="obra.id">
              <td><b>{{ obra.nome }}</b><small>{{ obra.endereco }}</small></td>
              <td><b>{{ obra.nomeCliente }}</b><small>Vendedor: {{ obra.nomeVendedor }}</small></td>
              <td>{{ obra.regiao }}</td>
              <td>{{ formatarData(obra.dataInicio) }}</td>
              <td><span :class="estaAtrasada(obra) ? 'late-text' : ''">{{ formatarData(obra.previsaoConclusao) }}</span></td>
              <td><button class="btn-export" type="button" @click="abrirPecas(obra)">{{ obra.quantidadePecas ?? 0 }} · Ver peças</button></td>
              <td><em :class="statusClass(obra.status)">{{ statusLabel(obra.status) }}</em></td>
              <td>
                <select v-if="!['Concluida', 'Cancelada'].includes(obra.status)" class="table-action-select" :value="obra.status" @change="solicitarStatus(obra, $event)">
                  <option value="Pendente">Pendente</option>
                  <option value="EmProducao">Em produção</option>
                  <option value="Concluida">Concluída</option>
                  <option value="Cancelada">Cancelada</option>
                </select>
                <span v-else>—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="panel-footer"><span class="footer-alert"><i class="dot-amber"></i> {{ totalAtrasadas }} obra(s) com prazo ultrapassado</span><span class="footer-link">Obras integradas à API</span></div>
    </section>

    <div v-if="modalAberto" class="modal-backdrop" @click.self="modalAberto = false">
      <div class="modal-card">
        <div class="modal-header"><h3>Nova Obra</h3><button class="modal-close" type="button" @click="modalAberto = false">✕</button></div>
        <form class="form-grid" @submit.prevent="salvarObra">
          <div class="form-field"><label>Nome da obra</label><input v-model.trim="novaObra.nome" type="text" required /></div>
          <div class="form-field"><label>Descrição</label><input v-model.trim="novaObra.descricao" type="text" /></div>
          <div class="form-field"><label>Endereço</label><input v-model.trim="novaObra.endereco" type="text" required /></div>
          <div class="form-field"><label>Região</label><input v-model.trim="novaObra.regiao" type="text" required /></div>
          <div class="form-field"><label>Data de início</label><input v-model="novaObra.dataInicio" type="date" :min="hoje" :max="dataLimite" required /></div>
          <div class="form-field"><label>Previsão de conclusão</label><input v-model="novaObra.previsaoConclusao" type="date" :min="novaObra.dataInicio || hoje" :max="dataLimite" required /></div>
          <div class="form-field"><label>Cliente</label><select v-model.number="novaObra.clienteId" required><option :value="0" disabled>Selecione...</option><option v-for="cliente in clientesAtivos" :key="cliente.id" :value="cliente.id">{{ cliente.nome }}</option></select></div>
          <div class="form-field"><label>Vendedor</label><select v-model.number="novaObra.vendedorId" required><option :value="0" disabled>Selecione...</option><option v-for="vendedor in vendedores" :key="vendedor.id" :value="vendedor.id">{{ vendedor.nome }} · {{ vendedor.matricula }}</option></select></div>
          <p v-if="clientesAtivos.length === 0" class="form-hint">Cadastre um cliente ativo antes de criar uma obra.</p>
          <p v-if="vendedores.length === 0" class="form-hint">É necessário ter um funcionário ativo com cargo Vendedor.</p>
          <p v-if="erroForm" class="form-error">{{ erroForm }}</p>
          <div class="modal-actions"><button type="button" class="btn-export" @click="modalAberto = false">Cancelar</button><button type="submit" class="btn-primary" :disabled="salvando || !clientesAtivos.length || !vendedores.length">{{ salvando ? 'Salvando...' : 'Criar Obra' }}</button></div>
        </form>
      </div>
    </div>

    <div v-if="obraPecas" class="modal-backdrop" @click.self="obraPecas = null">
      <div class="modal-card detail-modal">
        <div class="modal-header"><div><h3>Peças da obra</h3></div><button class="modal-close" type="button" @click="obraPecas = null">✕</button></div>
        <div class="detail-meta"><span><b>Obra:</b> {{ obraPecas.nome }}</span><span><b>Cliente:</b> {{ obraPecas.nomeCliente }}</span><span><b>Região:</b> {{ obraPecas.regiao }}</span><span><b>Previsão:</b> {{ formatarData(obraPecas.previsaoConclusao) }}</span></div>
        <PecasResumo :pecas="pecasDaObra" :carregando="carregandoPecas" />
        <div class="modal-actions"><button type="button" class="btn-export" @click="obraPecas = null">Fechar</button></div>
      </div>
    </div>

    <ConfirmDialog
      :aberto="!!confirmacao"
      :titulo="confirmacao ? (confirmacao.status === 'Concluida' ? 'Concluir obra?' : 'Cancelar obra?') : ''"
      :mensagem="confirmacao ? mensagemConfirmacao : ''"
      :confirmar-texto="confirmacao?.status === 'Concluida' ? 'Sim, concluir' : 'Sim, cancelar obra'"
      cancelar-texto="Voltar"
      perigo
      @confirmar="confirmarStatus"
      @cancelar="cancelarStatus"
    />
  </section>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import api, { mensagemErro } from '../services/api';
import { abrirDocumento } from '../services/documentos';
import { hojeISO, dataMaximaISO, validarDataNaoPassada } from '../services/datas';
import { mesclarPeca } from '../services/pecasExtras';
import FluxoProcesso from '../components/FluxoProcesso.vue';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import PecasResumo from '../components/PecasResumo.vue';

const obras = ref([]);
const clientes = ref([]);
const funcionarios = ref([]);
const loading = ref(false);
const salvando = ref(false);
const modalAberto = ref(false);
const busca = ref('');
const filtroStatus = ref('');
const erro = ref('');
const erroForm = ref('');
const hoje = hojeISO();
const dataLimite = dataMaximaISO();
const obraPecas = ref(null);
const pecasDaObra = ref([]);
const carregandoPecas = ref(false);
const confirmacao = ref(null);
const mensagemConfirmacao = computed(() => {
  if (!confirmacao.value) return '';
  const { obra, status } = confirmacao.value;
  return status === 'Concluida'
    ? `Marcar a obra “${obra.nome}” como concluída? Depois disso ela ficará bloqueada para novas alterações.`
    : `Cancelar a obra “${obra.nome}”? Depois disso ela ficará bloqueada para novas alterações e esta ação não pode ser desfeita.`;
});
const novaObra = reactive({ nome: '', descricao: '', endereco: '', regiao: '', dataInicio: '', previsaoConclusao: '', clienteId: 0, vendedorId: 0 });
const clientesAtivos = computed(() => clientes.value.filter((c) => c.status === 'Ativo'));
const vendedores = computed(() => funcionarios.value.filter((f) => f.cargo === 'Vendedor' && f.status === 'Ativo'));
const obrasFiltradas = computed(() => obras.value.filter((o) => {
  const termo = busca.value.trim().toLocaleLowerCase('pt-BR');
  const texto = `${o.nome || ''} ${o.nomeCliente || ''} ${o.endereco || ''}`.toLocaleLowerCase('pt-BR');
  return (!termo || texto.includes(termo)) && (!filtroStatus.value || o.status === filtroStatus.value);
}));
const totalEmProducao = computed(() => obras.value.filter((o) => o.status === 'EmProducao').length);
const totalAtrasadas = computed(() => obras.value.filter(estaAtrasada).length);

function hojeLocal() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const dia = String(hoje.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}
function estaAtrasada(obra) {
  const data = String(obra.previsaoConclusao || '').slice(0, 10);
  return data && data < hojeLocal() && !['Concluida', 'Cancelada'].includes(obra.status);
}
function formatarData(data) {
  if (!data) return '—';
  const parsed = new Date(data);
  return Number.isNaN(parsed.getTime()) ? data : parsed.toLocaleDateString('pt-BR');
}
function statusLabel(status) {
  return ({ Pendente: 'Pendente', EmProducao: 'Em produção', Concluida: 'Concluída', Cancelada: 'Cancelada' })[status] || status;
}
function statusClass(status) {
  if (status === 'Concluida') return 'done';
  if (status === 'Cancelada') return 'late';
  return status === 'Pendente' ? 'wait' : '';
}
function gerarDocumento() {
  const linhasObras = obrasFiltradas.value.map((obra) => [
    `#${obra.id}`,
    obra.nome || '—',
    obra.descricao || '—',
    obra.nomeCliente || '—',
    obra.nomeVendedor || '—',
    obra.endereco || '—',
    obra.regiao || '—',
    formatarData(obra.dataInicio),
    formatarData(obra.previsaoConclusao),
    estaAtrasada(obra) ? 'Atrasada' : 'Dentro do prazo',
    obra.quantidadePecas ?? 0,
    statusLabel(obra.status)
  ]);

  abrirDocumento({
    titulo: 'Controle de Prazos e Fábrica',
    subtitulo: `Acompanhamento das obras e previsões de conclusão. Filtros aplicados: ${busca.value ? `busca “${busca.value}”` : 'sem busca'} · ${filtroStatus.value ? statusLabel(filtroStatus.value) : 'todos os status'}.`,
    indicadores: [
      { rotulo: 'Obras exibidas', valor: obrasFiltradas.value.length },
      { rotulo: 'Total de obras', valor: obras.value.length },
      { rotulo: 'Em produção', valor: totalEmProducao.value },
      { rotulo: 'Fora do prazo', valor: totalAtrasadas.value }
    ],
    secoes: [
      {
        titulo: 'Obras e prazos',
        colunas: ['Identificação', 'Obra', 'Descrição', 'Cliente', 'Vendedor', 'Endereço', 'Região', 'Início', 'Previsão de conclusão', 'Prazo', 'Peças', 'Status'],
        linhas: linhasObras
      }
    ]
  });
}
async function carregarObras() {
  loading.value = true;
  erro.value = '';
  try {
    const { data } = await api.get('/Obra');
    obras.value = Array.isArray(data) ? data : [];
  } catch (error) {
    erro.value = mensagemErro(error, 'Não foi possível carregar as obras.');
  } finally {
    loading.value = false;
  }
}
async function abrirModal() {
  erroForm.value = '';
  try {
    const [clientesRes, funcionariosRes] = await Promise.all([
      api.get('/Cliente'),
      api.get('/Funcionario', { params: { pagina: 1, quantidade: 100 } })
    ]);
    clientes.value = Array.isArray(clientesRes.data) ? clientesRes.data : [];
    funcionarios.value = funcionariosRes.data?.funcionarios || [];
    novaObra.clienteId = clientesAtivos.value[0]?.id || 0;
    novaObra.vendedorId = vendedores.value[0]?.id || 0;
    modalAberto.value = true;
  } catch (error) {
    alert(mensagemErro(error, 'Não foi possível carregar clientes e vendedores.'));
  }
}
async function salvarObra() {
  erroForm.value = validarDataNaoPassada(novaObra.dataInicio, 'A data de início')
    || validarDataNaoPassada(novaObra.previsaoConclusao, 'A previsão de conclusão', novaObra.dataInicio);
  if (erroForm.value) return;
  salvando.value = true;
  try {
    await api.post('/Obra', {
      ...novaObra,
      descricao: novaObra.descricao || null,
      dataInicio: `${novaObra.dataInicio}T00:00:00`,
      previsaoConclusao: `${novaObra.previsaoConclusao}T00:00:00`
    });
    modalAberto.value = false;
    Object.assign(novaObra, { nome: '', descricao: '', endereco: '', regiao: '', dataInicio: '', previsaoConclusao: '', clienteId: clientesAtivos.value[0]?.id || 0, vendedorId: vendedores.value[0]?.id || 0 });
    await carregarObras();
  } catch (error) {
    alert(mensagemErro(error, 'Erro ao cadastrar obra.'));
  } finally {
    salvando.value = false;
  }
}
async function abrirPecas(obra) {
  obraPecas.value = obra;
  pecasDaObra.value = [];
  carregandoPecas.value = true;
  try {
    const { data } = await api.get('/Peca');
    pecasDaObra.value = (Array.isArray(data) ? data : []).filter((p) => p.obraId === obra.id).map(mesclarPeca);
  } catch (error) {
    alert(mensagemErro(error, 'Não foi possível carregar as peças da obra.'));
  } finally {
    carregandoPecas.value = false;
  }
}
// Concluir/cancelar exige confirmação; os demais status são aplicados direto.
function solicitarStatus(obra, evento) {
  const status = evento.target.value;
  if (['Concluida', 'Cancelada'].includes(status)) {
    confirmacao.value = { obra, status, elemento: evento.target };
    return;
  }
  alterarStatus(obra, status);
}
function cancelarStatus() {
  if (confirmacao.value) confirmacao.value.elemento.value = confirmacao.value.obra.status;
  confirmacao.value = null;
}
async function confirmarStatus() {
  const { obra, status } = confirmacao.value;
  confirmacao.value = null;
  await alterarStatus(obra, status);
}
async function alterarStatus(obra, status) {
  try {
    await api.patch(`/Obra/${obra.id}/status`, { status });
    await carregarObras();
  } catch (error) {
    alert(mensagemErro(error, 'Não foi possível atualizar o status da obra.'));
    await carregarObras();
  }
}
onMounted(carregarObras);
</script>
