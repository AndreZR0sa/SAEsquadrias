<template>
  <section class="content">
    <FluxoProcesso atual="pecas" dica="As peças são o último passo: cadastre-as depois da obra, do orçamento técnico e da instalação, informando medidas, material e (se for vidro) a cor." />

    <div class="page-header-row">
      <div class="page-heading"><span class="breadcrumb">PEÇAS & PRODUÇÃO</span><h1>Peças das Obras</h1><p>Cadastre peças por obra, com medidas e material, e acompanhe o status de instalação.</p></div>
      <div class="header-actions"><button class="btn-export" type="button" @click="gerarDocumento">⇩ Gerar documento</button><button class="btn-export" @click="carregarDados">↻ Atualizar</button><button class="btn-primary" @click="abrirNovo">+ Nova Peça</button></div>
    </div>
    <div class="kpi-grid">
      <article class="kpi-card"><div class="kpi-icon blue">📦</div><div class="kpi-data"><span class="kpi-label">REGISTROS DE PEÇAS</span><strong class="kpi-value">{{ pecas.length }}</strong><span class="kpi-sub">Itens cadastrados</span></div></article>
      <article class="kpi-card"><div class="kpi-icon cyan">⚙</div><div class="kpi-data"><span class="kpi-label">QUANTIDADE PENDENTE</span><strong class="kpi-value">{{ quantidadePendente }}</strong><span class="kpi-sub">Unidades aguardando instalação</span></div></article>
      <article class="kpi-card"><div class="kpi-icon amber">✓</div><div class="kpi-data"><span class="kpi-label">QUANTIDADE INSTALADA</span><strong class="kpi-value">{{ quantidadeInstalada }}</strong><span class="kpi-sub">Unidades concluídas</span></div></article>
    </div>
    <section class="list-panel">
      <div class="panel-heading"><h2><span>▤</span> Cadastro de Peças</h2><small><i></i> {{ pecasFiltradas.length }} registros</small></div>
      <div class="filter-bar">
        <div class="search-box"><span>🔍</span><input v-model="busca" type="text" placeholder="Buscar nome, material ou obra..." /></div>
        <select v-model="filtroMaterial" class="filter-select"><option value="">Todos os materiais</option><option v-for="m in MATERIAIS" :key="m" :value="m">{{ m }}</option></select>
        <select v-model="filtroStatus" class="filter-select"><option value="">Todos os status</option><option value="Pendente">Pendente</option><option value="Instalada">Instalada</option></select>
      </div>
      <div v-if="loading" class="empty-state">Carregando peças...</div><div v-else-if="erro" class="empty-state">{{ erro }}</div><div v-else-if="pecasFiltradas.length === 0" class="empty-state">Nenhuma peça cadastrada.</div>
      <div v-else class="table-wrap">
        <table>
          <thead><tr><th>PEÇA</th><th>OBRA</th><th>MEDIDAS (L × A)</th><th>MATERIAL / COR</th><th>QTD.</th><th>STATUS</th><th>ALTERAR STATUS</th><th>EDITAR</th></tr></thead>
          <tbody>
            <tr v-for="peca in pecasFiltradas" :key="peca.id">
              <td><b>{{ peca.descricao }}</b><small>ID #{{ peca.id }}</small></td>
              <td>{{ nomeObra(peca.obraId) }}</td>
              <td>{{ formatarMedidas(peca) }}</td>
              <td>{{ descricaoMaterial(peca) }}</td>
              <td>{{ peca.quantidade }}</td>
              <td><em :class="peca.status === 'Instalada' ? 'done' : 'wait'">{{ peca.status }}</em></td>
              <td><button class="btn-export" type="button" @click="alternarStatus(peca)">{{ peca.status === 'Pendente' ? 'Marcar instalada' : 'Marcar pendente' }}</button></td>
              <td><button class="btn-export" type="button" @click="editar(peca)">Editar</button></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="panel-footer"><span class="footer-alert"><i class="dot-green"></i> Dados da API HOVICEsquadrias</span><span class="footer-link">{{ obras.length }} obras vinculáveis</span></div>
    </section>

    <div v-if="modalAberto" class="modal-backdrop" @click.self="fecharModal">
      <div class="modal-card">
        <div class="modal-header"><h3>{{ editandoId ? 'Editar Peça' : 'Cadastrar Peça' }}</h3><button class="modal-close" type="button" @click="fecharModal">✕</button></div>
        <form class="form-grid" @submit.prevent="salvarPeca">
          <div class="form-field"><label>Nome da peça</label><input v-model.trim="form.descricao" type="text" maxlength="150" placeholder="Ex.: Janela de correr 2 folhas" required /></div>
          <div class="form-grid-2">
            <div class="form-field"><label>Largura (cm)</label><input v-model.number="form.largura" type="number" min="1" max="1000" step="0.1" required /></div>
            <div class="form-field"><label>Altura (cm)</label><input v-model.number="form.altura" type="number" min="1" max="1000" step="0.1" required /></div>
            <div class="form-field"><label>Tipo de material</label><select v-model="form.material" required><option value="" disabled>Selecione...</option><option v-for="m in MATERIAIS" :key="m" :value="m">{{ m }}</option></select></div>
            <div class="form-field"><label>Quantidade</label><input v-model.number="form.quantidade" type="number" min="1" step="1" required /></div>
          </div>
          <div v-if="form.material === 'Vidro'" class="form-field">
            <label>Cor do vidro</label>
            <select v-model="form.cor" required><option value="" disabled>Selecione...</option><option v-for="c in CORES_VIDRO" :key="c" :value="c">{{ c }}</option></select>
          </div>
          <div v-if="!editandoId" class="form-field"><label>Obra</label><select v-model.number="form.obraId" required><option :value="0" disabled>Selecione...</option><option v-for="obra in obrasDisponiveis" :key="obra.id" :value="obra.id">{{ obra.nome }} · {{ obra.nomeCliente }}</option></select></div>
          <p v-else class="field-hint">Obra vinculada: {{ nomeObra(form.obraId) }} (não pode ser alterada).</p>
          <p v-if="erroForm" class="form-error">{{ erroForm }}</p>
          <div class="modal-actions"><button type="button" class="btn-export" @click="fecharModal">Cancelar</button><button type="submit" class="btn-primary" :disabled="salvando">{{ salvando ? 'Salvando...' : 'Salvar Peça' }}</button></div>
        </form>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import api, { mensagemErro } from '../services/api';
import { abrirDocumento } from '../services/documentos';
import { MATERIAIS, CORES_VIDRO, mesclarPeca, salvarExtras, formatarMedidas, descricaoMaterial } from '../services/pecasExtras';
import FluxoProcesso from '../components/FluxoProcesso.vue';

const pecas = ref([]); const obras = ref([]); const loading = ref(false); const salvando = ref(false); const modalAberto = ref(false); const erro = ref(''); const erroForm = ref('');
const busca = ref(''); const filtroStatus = ref(''); const filtroMaterial = ref(''); const editandoId = ref(null);
const formVazio = () => ({ descricao: '', quantidade: 1, obraId: 0, altura: null, largura: null, material: '', cor: '' });
const form = reactive(formVazio());

const obrasDisponiveis = computed(() => obras.value.filter((obra) => !['Concluida', 'Cancelada'].includes(obra.status)));
const pecasFiltradas = computed(() => pecas.value.filter((p) => {
  const termo = busca.value.trim().toLocaleLowerCase('pt-BR');
  const texto = `${p.descricao || ''} ${p.material || ''} ${p.cor || ''} ${nomeObra(p.obraId)}`.toLocaleLowerCase('pt-BR');
  return (!termo || texto.includes(termo)) && (!filtroStatus.value || p.status === filtroStatus.value) && (!filtroMaterial.value || p.material === filtroMaterial.value);
}));
const quantidadePendente = computed(() => pecas.value.filter((p) => p.status === 'Pendente').reduce((s, p) => s + Number(p.quantidade || 0), 0));
const quantidadeInstalada = computed(() => pecas.value.filter((p) => p.status === 'Instalada').reduce((s, p) => s + Number(p.quantidade || 0), 0));
function nomeObra(id) { return obras.value.find((obra) => obra.id === id)?.nome || `Obra #${id}`; }

function gerarDocumento() {
  const linhasPecas = pecasFiltradas.value.map((peca) => [
    `#${peca.id}`, peca.descricao || '—', nomeObra(peca.obraId), formatarMedidas(peca), descricaoMaterial(peca), Number(peca.quantidade || 0), peca.status || '—'
  ]);
  abrirDocumento({
    titulo: 'Peças das Obras',
    subtitulo: `Relação de peças cadastradas e situação de instalação. Filtros aplicados: ${busca.value ? `busca “${busca.value}”` : 'sem busca'} · ${filtroMaterial.value || 'todos os materiais'} · ${filtroStatus.value || 'todos os status'}.`,
    indicadores: [
      { rotulo: 'Registros exibidos', valor: pecasFiltradas.value.length },
      { rotulo: 'Registros totais', valor: pecas.value.length },
      { rotulo: 'Unidades pendentes', valor: quantidadePendente.value },
      { rotulo: 'Unidades instaladas', valor: quantidadeInstalada.value }
    ],
    secoes: [{ titulo: 'Relação de peças', colunas: ['Identificação', 'Nome', 'Obra', 'Medidas (L × A)', 'Material / cor', 'Quantidade', 'Status'], linhas: linhasPecas }]
  });
}
async function carregarDados() {
  loading.value = true; erro.value = '';
  try {
    const [pecasRes, obrasRes] = await Promise.all([api.get('/Peca'), api.get('/Obra')]);
    pecas.value = (Array.isArray(pecasRes.data) ? pecasRes.data : []).map(mesclarPeca);
    obras.value = Array.isArray(obrasRes.data) ? obrasRes.data : [];
  } catch (error) { erro.value = mensagemErro(error, 'Não foi possível carregar as peças.'); }
  finally { loading.value = false; }
}
function abrirNovo() { editandoId.value = null; erroForm.value = ''; Object.assign(form, formVazio(), { obraId: obrasDisponiveis.value[0]?.id || 0 }); modalAberto.value = true; }
function editar(peca) {
  editandoId.value = peca.id; erroForm.value = '';
  Object.assign(form, { descricao: peca.descricao, quantidade: peca.quantidade, obraId: peca.obraId, altura: peca.altura, largura: peca.largura, material: peca.material || '', cor: peca.cor || '' });
  modalAberto.value = true;
}
function fecharModal() { modalAberto.value = false; editandoId.value = null; }

function validarForm() {
  if (!form.descricao) return 'Informe o nome da peça.';
  if (!(Number(form.largura) > 0) || !(Number(form.altura) > 0)) return 'Informe largura e altura maiores que zero.';
  if (!form.material) return 'Selecione o tipo de material.';
  if (form.material === 'Vidro' && !form.cor) return 'Selecione a cor do vidro.';
  if (!(Number(form.quantidade) >= 1) || !Number.isInteger(Number(form.quantidade))) return 'A quantidade deve ser um número inteiro maior que zero.';
  if (!editandoId.value && !form.obraId) return 'Selecione a obra da peça.';
  return '';
}

async function salvarPeca() {
  erroForm.value = validarForm();
  if (erroForm.value) return;
  salvando.value = true;
  const extras = { altura: Number(form.altura), largura: Number(form.largura), material: form.material, cor: form.material === 'Vidro' ? form.cor : '' };
  try {
    if (editandoId.value) {
      await api.put(`/Peca/${editandoId.value}`, { descricao: form.descricao, quantidade: form.quantidade, ...extras });
      salvarExtras(editandoId.value, extras);
    } else {
      const { data } = await api.post('/Peca', { descricao: form.descricao, quantidade: form.quantidade, obraId: form.obraId, ...extras });
      let novoId = data?.id;
      if (!novoId) {
        // A API não devolveu o registro criado: localiza a peça mais recente com a mesma obra e nome.
        const { data: lista } = await api.get('/Peca');
        novoId = (Array.isArray(lista) ? lista : []).filter((p) => p.obraId === form.obraId && p.descricao === form.descricao).map((p) => p.id).sort((a, b) => b - a)[0];
      }
      salvarExtras(novoId, extras);
    }
    fecharModal(); await carregarDados();
  } catch (error) { erroForm.value = mensagemErro(error, 'Não foi possível salvar a peça.'); }
  finally { salvando.value = false; }
}
async function alternarStatus(peca) {
  const status = peca.status === 'Pendente' ? 'Instalada' : 'Pendente';
  try { await api.patch(`/Peca/${peca.id}/status`, { status }); await carregarDados(); }
  catch (error) { alert(mensagemErro(error, 'Não foi possível atualizar o status da peça.')); }
}
onMounted(carregarDados);
</script>
