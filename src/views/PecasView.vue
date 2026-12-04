<template>
  <section class="content">
    <div class="page-header-row">
      <div class="page-heading"><span class="breadcrumb">PEÇAS & PRODUÇÃO</span><h1>Peças das Obras</h1><p>Cadastre peças por obra e acompanhe o status de instalação.</p></div>
      <div class="header-actions"><button class="btn-export" type="button" @click="gerarDocumento">⇩ Gerar documento</button><button class="btn-export" @click="carregarDados">↻ Atualizar</button><button class="btn-primary" @click="abrirNovo">+ Nova Peça</button></div>
    </div>
    <div class="kpi-grid">
      <article class="kpi-card"><div class="kpi-icon blue">📦</div><div class="kpi-data"><span class="kpi-label">REGISTROS DE PEÇAS</span><strong class="kpi-value">{{ pecas.length }}</strong><span class="kpi-sub">Itens cadastrados</span></div></article>
      <article class="kpi-card"><div class="kpi-icon cyan">⚙</div><div class="kpi-data"><span class="kpi-label">QUANTIDADE PENDENTE</span><strong class="kpi-value">{{ quantidadePendente }}</strong><span class="kpi-sub">Unidades aguardando instalação</span></div></article>
      <article class="kpi-card"><div class="kpi-icon amber">✓</div><div class="kpi-data"><span class="kpi-label">QUANTIDADE INSTALADA</span><strong class="kpi-value">{{ quantidadeInstalada }}</strong><span class="kpi-sub">Unidades concluídas</span></div></article>
    </div>
    <section class="list-panel">
      <div class="panel-heading"><h2><span>▤</span> Cadastro de Peças</h2><small><i></i> {{ pecasFiltradas.length }} registros</small></div>
      <div class="filter-bar"><div class="search-box"><span>🔍</span><input v-model="busca" type="text" placeholder="Buscar descrição ou obra..." /></div><select v-model="filtroStatus" class="filter-select"><option value="">Todos os status</option><option value="Pendente">Pendente</option><option value="Instalada">Instalada</option></select></div>
      <div v-if="loading" class="empty-state">Carregando peças...</div><div v-else-if="erro" class="empty-state">{{ erro }}</div><div v-else-if="pecasFiltradas.length === 0" class="empty-state">Nenhuma peça cadastrada.</div>
      <div v-else class="table-wrap"><table><thead><tr><th>DESCRIÇÃO</th><th>OBRA</th><th>QUANTIDADE</th><th>STATUS</th><th>ALTERAR STATUS</th><th>EDITAR</th></tr></thead><tbody><tr v-for="peca in pecasFiltradas" :key="peca.id"><td><b>{{ peca.descricao }}</b><small>ID #{{ peca.id }}</small></td><td>{{ nomeObra(peca.obraId) }}</td><td>{{ peca.quantidade }}</td><td><em :class="peca.status === 'Instalada' ? 'done' : 'wait'">{{ peca.status }}</em></td><td><button class="btn-export" type="button" @click="alternarStatus(peca)">{{ peca.status === 'Pendente' ? 'Marcar instalada' : 'Marcar pendente' }}</button></td><td><button class="btn-export" type="button" @click="editar(peca)">Editar</button></td></tr></tbody></table></div>
      <div class="panel-footer"><span class="footer-alert"><i class="dot-green"></i> Dados da API HOVICEsquadrias</span><span class="footer-link">{{ obras.length }} obras vinculáveis</span></div>
    </section>
    <div v-if="modalAberto" class="modal-backdrop" @click.self="fecharModal"><div class="modal-card"><div class="modal-header"><h3>{{ editandoId ? 'Editar Peça' : 'Cadastrar Peça' }}</h3><button class="modal-close" type="button" @click="fecharModal">✕</button></div><form class="form-grid" @submit.prevent="salvarPeca"><div class="form-field"><label>Descrição</label><input v-model.trim="form.descricao" type="text" required /></div><div class="form-field"><label>Quantidade</label><input v-model.number="form.quantidade" type="number" min="1" required /></div><div v-if="!editandoId" class="form-field"><label>Obra</label><select v-model.number="form.obraId" required><option :value="0" disabled>Selecione...</option><option v-for="obra in obrasDisponiveis" :key="obra.id" :value="obra.id">{{ obra.nome }} · {{ obra.nomeCliente }}</option></select></div><div class="modal-actions"><button type="button" class="btn-export" @click="fecharModal">Cancelar</button><button type="submit" class="btn-primary" :disabled="salvando">{{ salvando ? 'Salvando...' : 'Salvar Peça' }}</button></div></form></div></div>
  </section>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import api, { mensagemErro } from '../services/api';
import { abrirDocumento } from '../services/documentos';
const pecas = ref([]); const obras = ref([]); const loading = ref(false); const salvando = ref(false); const modalAberto = ref(false); const erro = ref(''); const busca = ref(''); const filtroStatus = ref(''); const editandoId = ref(null);
const form = reactive({ descricao: '', quantidade: 1, obraId: 0 });
const obrasDisponiveis = computed(() => obras.value.filter((obra) => !['Concluida', 'Cancelada'].includes(obra.status)));
const pecasFiltradas = computed(() => pecas.value.filter((p) => {
  const termo = busca.value.trim().toLocaleLowerCase('pt-BR');
  const nome = nomeObra(p.obraId).toLocaleLowerCase('pt-BR');
  const bateBusca = !termo || (p.descricao || '').toLocaleLowerCase('pt-BR').includes(termo) || nome.includes(termo);
  return bateBusca && (!filtroStatus.value || p.status === filtroStatus.value);
}));
const quantidadePendente = computed(() => pecas.value.filter((p) => p.status === 'Pendente').reduce((s, p) => s + Number(p.quantidade || 0), 0));
const quantidadeInstalada = computed(() => pecas.value.filter((p) => p.status === 'Instalada').reduce((s, p) => s + Number(p.quantidade || 0), 0));
function nomeObra(id) { return obras.value.find((obra) => obra.id === id)?.nome || `Obra #${id}`; }
function gerarDocumento() {
  const linhasPecas = pecasFiltradas.value.map((peca) => [
    `#${peca.id}`,
    peca.descricao || '—',
    nomeObra(peca.obraId),
    Number(peca.quantidade || 0),
    peca.status || '—'
  ]);

  abrirDocumento({
    titulo: 'Peças das Obras',
    subtitulo: `Relação de peças cadastradas e situação de instalação. Filtros aplicados: ${busca.value ? `busca “${busca.value}”` : 'sem busca'} · ${filtroStatus.value || 'todos os status'}.`,
    indicadores: [
      { rotulo: 'Registros exibidos', valor: pecasFiltradas.value.length },
      { rotulo: 'Registros totais', valor: pecas.value.length },
      { rotulo: 'Unidades pendentes', valor: quantidadePendente.value },
      { rotulo: 'Unidades instaladas', valor: quantidadeInstalada.value }
    ],
    secoes: [
      {
        titulo: 'Relação de peças',
        colunas: ['Identificação', 'Descrição', 'Obra', 'Quantidade', 'Status'],
        linhas: linhasPecas
      }
    ]
  });
}
async function carregarDados() {
  loading.value = true; erro.value = '';
  try { const [pecasRes, obrasRes] = await Promise.all([api.get('/Peca'), api.get('/Obra')]); pecas.value = Array.isArray(pecasRes.data) ? pecasRes.data : []; obras.value = Array.isArray(obrasRes.data) ? obrasRes.data : []; }
  catch (error) { erro.value = mensagemErro(error, 'Não foi possível carregar as peças.'); }
  finally { loading.value = false; }
}
function abrirNovo() { editandoId.value = null; Object.assign(form, { descricao: '', quantidade: 1, obraId: obrasDisponiveis.value[0]?.id || 0 }); modalAberto.value = true; }
function editar(peca) { editandoId.value = peca.id; Object.assign(form, { descricao: peca.descricao, quantidade: peca.quantidade, obraId: peca.obraId }); modalAberto.value = true; }
function fecharModal() { modalAberto.value = false; editandoId.value = null; }
async function salvarPeca() {
  salvando.value = true;
  try {
    if (editandoId.value) await api.put(`/Peca/${editandoId.value}`, { descricao: form.descricao, quantidade: form.quantidade });
    else await api.post('/Peca', { descricao: form.descricao, quantidade: form.quantidade, obraId: form.obraId });
    fecharModal(); await carregarDados();
  } catch (error) { alert(mensagemErro(error, 'Não foi possível salvar a peça.')); }
  finally { salvando.value = false; }
}
async function alternarStatus(peca) {
  const status = peca.status === 'Pendente' ? 'Instalada' : 'Pendente';
  try { await api.patch(`/Peca/${peca.id}/status`, { status }); await carregarDados(); }
  catch (error) { alert(mensagemErro(error, 'Não foi possível atualizar o status da peça.')); }
}
onMounted(carregarDados);
</script>
