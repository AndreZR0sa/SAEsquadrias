<template>
  <section class="content records-page">
    <div class="page-header-row">
      <div class="page-heading">
        <span class="breadcrumb">ACOMPANHAMENTO OPERACIONAL</span>
        <h1>Relatórios e Ocorrências</h1>
        <p>Consulte os registros enviados pela equipe de campo e acompanhe as ocorrências das instalações.</p>
      </div>
      <div class="header-actions">
        <button class="btn-export" type="button" :disabled="loading" @click="gerarDocumento">⇩ Gerar documento</button>
        <button class="btn-export" type="button" :disabled="loading" @click="carregarDados">↻ Atualizar registros</button>
      </div>
    </div>

    <div class="kpi-grid">
      <article class="kpi-card">
        <div class="kpi-icon blue">🗂</div>
        <div class="kpi-data"><span class="kpi-label">TOTAL DE REGISTROS</span><strong class="kpi-value">{{ totalRegistros }}</strong><span class="kpi-sub">Ocorrências e conclusões</span></div>
      </article>
      <article class="kpi-card">
        <div class="kpi-icon amber">⚠</div>
        <div class="kpi-data"><span class="kpi-label">OCORRÊNCIAS EM ABERTO</span><strong class="kpi-value">{{ ocorrenciasAbertas }}</strong><span class="kpi-sub">Pendentes ou em andamento</span></div>
      </article>
      <article class="kpi-card">
        <div class="kpi-icon cyan">✓</div>
        <div class="kpi-data"><span class="kpi-label">RELATÓRIOS DE CONCLUSÃO</span><strong class="kpi-value">{{ relatorios.length }}</strong><span class="kpi-sub">Serviços documentados</span></div>
      </article>
    </div>

    <div class="record-filters">
      <div class="search-box">
        <span>🔍</span>
        <input v-model="busca" type="search" placeholder="Buscar por obra, funcionário ou descrição..." />
      </div>
      <select v-model="filtroTipo" class="filter-select" aria-label="Tipo de registro">
        <option value="Todos">Todos os registros</option>
        <option value="Ocorrencia">Ocorrências</option>
        <option value="Relatorio">Relatórios de conclusão</option>
      </select>
      <select v-model="filtroStatus" class="filter-select" aria-label="Status">
        <option value="">Todos os status</option>
        <option value="Pendente">Pendente</option>
        <option value="EmAndamento">Em andamento</option>
        <option value="Resolvida">Resolvida</option>
        <option value="Cancelada">Cancelada</option>
        <option value="Concluido">Conclusão enviada</option>
      </select>
      <input v-model="periodoInicio" class="filter-select date-filter" type="date" :max="periodoFim || undefined" aria-label="Data inicial" />
      <input v-model="periodoFim" class="filter-select date-filter" type="date" :min="periodoInicio || undefined" aria-label="Data final" />
    </div>

    <section class="list-panel records-panel">
      <div class="panel-heading">
        <h2><span>▤</span> Registros enviados</h2>
        <small><i></i> {{ registrosFiltrados.length }} encontrados</small>
      </div>

      <div v-if="loading" class="empty-state">Carregando ocorrências e relatórios...</div>
      <div v-else-if="erro" class="empty-state error-state">{{ erro }}</div>
      <div v-else-if="registrosFiltrados.length === 0" class="empty-state">Nenhum registro corresponde aos filtros selecionados.</div>
      <div v-else class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>TIPO / IDENTIFICAÇÃO</th>
              <th>OBRA / FUNCIONÁRIO</th>
              <th>DESCRIÇÃO</th>
              <th>DATA DO REGISTRO</th>
              <th>SITUAÇÃO</th>
              <th>DETALHES</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="registro in registrosFiltrados" :key="`${registro.tipo}-${registro.id}`">
              <td>
                <span :class="['record-type', registro.tipo === 'Ocorrencia' ? 'type-occurrence' : 'type-report']">
                  {{ registro.tipo === 'Ocorrencia' ? 'Ocorrência' : 'Conclusão' }}
                </span>
                <small>#{{ registro.id }}</small>
              </td>
              <td><b>{{ registro.nomeObra || 'Obra não informada' }}</b><small>{{ registro.nomeFuncionario || 'Funcionário não informado' }}</small></td>
              <td class="description-cell"><b>{{ registro.titulo }}</b><small>{{ registro.resumo }}</small></td>
              <td>{{ formatarData(registro.data) }}</td>
              <td><em :class="classeStatus(registro.status)">{{ labelStatus(registro.status, registro.tipo) }}</em></td>
              <td><button class="btn-export table-action" type="button" @click="abrirDetalhes(registro)">Visualizar</button></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="panel-footer">
        <span class="footer-alert"><i class="dot-green"></i> Consulta integrada à API</span>
        <span class="footer-link">{{ ocorrencias.length }} ocorrências · {{ relatorios.length }} conclusões</span>
      </div>
    </section>

    <div v-if="detalhe" class="modal-backdrop" @click.self="fecharDetalhes">
      <section class="modal-card detail-modal">
        <div class="modal-header">
          <div>
            <span class="detail-kicker">{{ detalhe.tipo === 'Ocorrencia' ? 'REGISTRO DE OCORRÊNCIA' : 'RELATÓRIO DE CONCLUSÃO' }}</span>
            <h3>{{ detalhe.item.nomeObra || 'Obra' }} · #{{ detalhe.item.id }}</h3>
          </div>
          <button class="modal-close" type="button" aria-label="Fechar" @click="fecharDetalhes">✕</button>
        </div>

        <div class="detail-grid">
          <div><small>Funcionário responsável</small><b>{{ detalhe.item.nomeFuncionario || '—' }}</b></div>
          <div><small>Data do registro</small><b>{{ formatarData(detalhe.item.dataOcorrencia || detalhe.item.dataConclusao) }}</b></div>
          <div v-if="detalhe.item.instalacaoId"><small>Instalação</small><b>#{{ detalhe.item.instalacaoId }}</b></div>
          <div><small>Situação</small><b>{{ labelStatus(detalhe.item.status || 'Concluido', detalhe.tipo) }}</b></div>
        </div>

        <div v-if="detalhe.tipo === 'Ocorrencia'" class="detail-section">
          <div class="detail-grid two-columns">
            <div><small>Tipo de ocorrência</small><b>{{ detalhe.item.tipo }}</b></div>
            <div><small>Material afetado</small><b>{{ detalhe.item.materialAfetado }}</b></div>
          </div>
          <div class="detail-text"><small>Descrição do ocorrido</small><p>{{ detalhe.item.descricao }}</p></div>
          <div class="status-editor">
            <label for="novoStatusOcorrencia">Atualizar acompanhamento</label>
            <div class="status-editor-row">
              <select id="novoStatusOcorrencia" v-model="statusSelecionado" class="filter-select">
                <option value="Pendente">Pendente</option>
                <option value="EmAndamento">Em andamento</option>
                <option value="Resolvida">Resolvida</option>
                <option value="Cancelada">Cancelada</option>
              </select>
              <button class="btn-primary" type="button" :disabled="atualizandoStatus || statusSelecionado === detalhe.item.status" @click="salvarStatusOcorrencia">
                {{ atualizandoStatus ? 'Salvando...' : 'Salvar status' }}
              </button>
            </div>
          </div>
        </div>

        <div v-else class="detail-section">
          <div class="detail-text"><small>Descrição do serviço concluído</small><p>{{ detalhe.item.descricao }}</p></div>
          <div v-if="detalhe.item.observacoes" class="detail-text"><small>Observações</small><p>{{ detalhe.item.observacoes }}</p></div>
        </div>

        <div class="detail-section">
          <div class="detail-section-heading"><b>Evidências fotográficas</b><span>{{ imagensDetalhe.length }} arquivo(s)</span></div>
          <div v-if="carregandoImagens" class="image-loading">Carregando imagens protegidas...</div>
          <div v-else-if="!imagensDetalhe.length" class="image-loading">Nenhuma foto anexada a este registro.</div>
          <div v-else class="evidence-grid">
            <div v-for="(imagem, index) in imagensDetalhe" :key="`${imagem.path}-${index}`" class="evidence-item">
              <img v-if="imagem.url" :src="imagem.url" alt="Evidência enviada" />
              <span v-else>Imagem indisponível</span>
            </div>
          </div>
        </div>

        <div class="modal-actions"><button class="btn-export" type="button" @click="fecharDetalhes">Fechar</button></div>
      </section>
    </div>
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import api, { mensagemErro } from '../services/api';
import { abrirDocumento } from '../services/documentos';

const ocorrencias = ref([]);
const relatorios = ref([]);
const loading = ref(false);
const erro = ref('');
const busca = ref('');
const filtroTipo = ref('Todos');
const filtroStatus = ref('');
const periodoInicio = ref('');
const periodoFim = ref('');
const detalhe = ref(null);
const imagensDetalhe = ref([]);
const carregandoImagens = ref(false);
const statusSelecionado = ref('Pendente');
const atualizandoStatus = ref(false);

const totalRegistros = computed(() => ocorrencias.value.length + relatorios.value.length);
const ocorrenciasAbertas = computed(() => ocorrencias.value.filter((item) => ['Pendente', 'EmAndamento'].includes(item.status)).length);

const registros = computed(() => {
  const itensOcorrencias = ocorrencias.value.map((item) => ({
    id: item.id,
    tipo: 'Ocorrencia',
    itemOriginal: item,
    nomeObra: item.nomeObra,
    nomeFuncionario: item.nomeFuncionario,
    titulo: item.tipo || 'Ocorrência',
    resumo: `${item.materialAfetado || 'Material não informado'} — ${item.descricao || ''}`,
    descricaoBusca: `${item.tipo || ''} ${item.materialAfetado || ''} ${item.descricao || ''}`,
    data: item.dataOcorrencia,
    status: item.status
  }));

  const itensRelatorios = relatorios.value.map((item) => ({
    id: item.id,
    tipo: 'Relatorio',
    itemOriginal: item,
    nomeObra: item.nomeObra,
    nomeFuncionario: item.nomeFuncionario,
    titulo: 'Serviço concluído',
    resumo: item.descricao || '',
    descricaoBusca: `${item.descricao || ''} ${item.observacoes || ''}`,
    data: item.dataConclusao,
    status: 'Concluido'
  }));

  return [...itensOcorrencias, ...itensRelatorios].sort((a, b) => new Date(b.data || 0) - new Date(a.data || 0));
});

const registrosFiltrados = computed(() => {
  const termo = busca.value.trim().toLocaleLowerCase('pt-BR');
  return registros.value.filter((registro) => {
    const texto = `${registro.nomeObra || ''} ${registro.nomeFuncionario || ''} ${registro.titulo || ''} ${registro.descricaoBusca || ''}`.toLocaleLowerCase('pt-BR');
    if (termo && !texto.includes(termo)) return false;
    if (filtroTipo.value === 'Ocorrencia' && registro.tipo !== 'Ocorrencia') return false;
    if (filtroTipo.value === 'Relatorio' && registro.tipo !== 'Relatorio') return false;
    if (filtroStatus.value && registro.status !== filtroStatus.value) return false;
    if (periodoInicio.value && new Date(registro.data) < new Date(`${periodoInicio.value}T00:00:00`)) return false;
    if (periodoFim.value && new Date(registro.data) > new Date(`${periodoFim.value}T23:59:59`)) return false;
    return true;
  });
});

function formatarData(valor) {
  if (!valor) return '—';
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? '—' : data.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function labelStatus(status, tipo) {
  if (tipo === 'Relatorio') return 'Conclusão enviada';
  return ({ Pendente: 'Pendente', EmAndamento: 'Em andamento', Resolvida: 'Resolvida', Cancelada: 'Cancelada' })[status] || status || '—';
}

function classeStatus(status) {
  if (status === 'Resolvida' || status === 'Concluido') return 'done';
  if (status === 'Cancelada') return 'late';
  if (status === 'Pendente') return 'wait';
  return 'status-progress';
}

function blobParaDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result || ''));
    leitor.onerror = () => reject(new Error('Não foi possível ler uma evidência fotográfica.'));
    leitor.readAsDataURL(blob);
  });
}

async function carregarImagensParaDocumento(registrosSelecionados) {
  const arquivos = registrosSelecionados.flatMap((registro) => {
    const item = registro.itemOriginal;
    const urls = registro.tipo === 'Relatorio'
      ? [item.fotoUrl].filter(Boolean)
      : (item.fotosUrls || []).filter(Boolean);
    return urls.map((url, indice) => ({
      url,
      legenda: `${registro.tipo === 'Ocorrencia' ? 'Ocorrência' : 'Relatório'} #${item.id} · evidência ${indice + 1}`
    }));
  });

  const resultados = await Promise.all(arquivos.map(async (arquivo) => {
    try {
      const resposta = await api.get(caminhoImagemApi(arquivo.url), { responseType: 'blob' });
      return { src: await blobParaDataUrl(resposta.data), legenda: arquivo.legenda };
    } catch {
      return null;
    }
  }));

  return resultados.filter(Boolean);
}

async function gerarDocumento() {
  // Abre a janela antes das requisições assíncronas para evitar bloqueio de pop-up.
  const janela = window.open('', '_blank');
  if (!janela) {
    alert('Permita pop-ups para este endereço e tente gerar o documento novamente.');
    return;
  }
  janela.document.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Preparando documento</title></head><body style="font-family:Arial;padding:32px;color:#14243b"><h2>Preparando documento...</h2><p>Carregando os registros e as evidências fotográficas.</p></body></html>');
  janela.document.close();

  const ocorrenciasSelecionadas = registrosFiltrados.value.filter((registro) => registro.tipo === 'Ocorrencia');
  const relatoriosSelecionados = registrosFiltrados.value.filter((registro) => registro.tipo === 'Relatorio');

  const linhasOcorrencias = ocorrenciasSelecionadas.map((registro) => {
    const item = registro.itemOriginal;
    return [
      `#${item.id}`,
      item.nomeObra || 'Obra não informada',
      item.nomeFuncionario || 'Não informado',
      item.tipo || 'Ocorrência',
      item.materialAfetado || '—',
      item.descricao || '—',
      formatarData(item.dataOcorrencia),
      labelStatus(item.status, 'Ocorrencia'),
      item.instalacaoId ? `#${item.instalacaoId}` : '—',
      `${(item.fotosUrls || []).length} foto(s)`
    ];
  });

  const linhasRelatorios = relatoriosSelecionados.map((registro) => {
    const item = registro.itemOriginal;
    return [
      `#${item.id}`,
      item.nomeObra || 'Obra não informada',
      item.nomeFuncionario || 'Não informado',
      item.descricao || '—',
      item.observacoes || '—',
      formatarData(item.dataConclusao),
      'Conclusão enviada',
      item.instalacaoId ? `#${item.instalacaoId}` : '—',
      item.fotoUrl ? '1 foto' : 'Sem foto'
    ];
  });

  const filtros = [
    filtroTipo.value !== 'Todos' ? `Tipo: ${filtroTipo.value === 'Ocorrencia' ? 'Ocorrências' : 'Relatórios'}` : 'Tipos: todos',
    filtroStatus.value ? `Status: ${labelStatus(filtroStatus.value, filtroStatus.value === 'Concluido' ? 'Relatorio' : 'Ocorrencia')}` : 'Status: todos',
    periodoInicio.value ? `De: ${periodoInicio.value}` : '',
    periodoFim.value ? `Até: ${periodoFim.value}` : ''
  ].filter(Boolean).join(' · ');

  const imagensDocumento = await carregarImagensParaDocumento(registrosFiltrados.value);
  const totalFotosEsperadas = registrosFiltrados.value.reduce((total, registro) => {
    const item = registro.itemOriginal;
    return total + (registro.tipo === 'Relatorio' ? (item.fotoUrl ? 1 : 0) : (item.fotosUrls || []).length);
  }, 0);

  abrirDocumento({
    titulo: 'Relatórios e Ocorrências',
    subtitulo: `Registros administrativos e evidências cadastradas pela equipe de campo. Filtros aplicados: ${filtros}. ${imagensDocumento.length} de ${totalFotosEsperadas} evidência(s) fotográfica(s) carregada(s) no documento.`,
    indicadores: [
      { rotulo: 'Registros exibidos', valor: registrosFiltrados.value.length },
      { rotulo: 'Ocorrências', valor: ocorrenciasSelecionadas.length },
      { rotulo: 'Relatórios de conclusão', valor: relatoriosSelecionados.length },
      { rotulo: 'Ocorrências em aberto', valor: ocorrenciasSelecionadas.filter((r) => ['Pendente', 'EmAndamento'].includes(r.status)).length }
    ],
    secoes: [
      {
        titulo: 'Ocorrências',
        colunas: ['Identificação', 'Obra', 'Funcionário', 'Tipo', 'Material afetado', 'Descrição', 'Data', 'Situação', 'Instalação', 'Evidências'],
        linhas: linhasOcorrencias,
        imagens: imagensDocumento.filter((imagem) => imagem.legenda.startsWith('Ocorrência'))
      },
      {
        titulo: 'Relatórios de conclusão',
        colunas: ['Identificação', 'Obra', 'Funcionário', 'Descrição do serviço', 'Observações', 'Data', 'Situação', 'Instalação', 'Evidências'],
        linhas: linhasRelatorios,
        imagens: imagensDocumento.filter((imagem) => imagem.legenda.startsWith('Relatório'))
      }
    ]
  }, janela);
}

async function carregarDados() {
  loading.value = true;
  erro.value = '';
  const [ocorrenciasResult, relatoriosResult] = await Promise.allSettled([
    api.get('/Ocorrencia'),
    api.get('/RelatorioConclusao')
  ]);

  if (ocorrenciasResult.status === 'fulfilled') {
    ocorrencias.value = Array.isArray(ocorrenciasResult.value.data) ? ocorrenciasResult.value.data : [];
  } else {
    ocorrencias.value = [];
  }

  if (relatoriosResult.status === 'fulfilled') {
    relatorios.value = Array.isArray(relatoriosResult.value.data) ? relatoriosResult.value.data : [];
  } else {
    relatorios.value = [];
  }

  if (ocorrenciasResult.status === 'rejected' && relatoriosResult.status === 'rejected') {
    erro.value = mensagemErro(ocorrenciasResult.reason, 'Não foi possível carregar os registros administrativos.');
  } else if (ocorrenciasResult.status === 'rejected' || relatoriosResult.status === 'rejected') {
    erro.value = 'Parte dos registros não pôde ser carregada. Verifique a conexão com a API e atualize a tela.';
  }

  loading.value = false;
}

function caminhoImagemApi(url) {
  if (!url) return '';
  try {
    const pathname = new URL(url, window.location.origin).pathname;
    return pathname.replace(/^\/api(?=\/)/i, '') + new URL(url, window.location.origin).search;
  } catch {
    return String(url).replace(/^\/api(?=\/)/i, '');
  }
}

function liberarImagens() {
  imagensDetalhe.value.forEach((imagem) => {
    if (imagem.url) URL.revokeObjectURL(imagem.url);
  });
  imagensDetalhe.value = [];
}

async function abrirDetalhes(registro) {
  liberarImagens();
  detalhe.value = { tipo: registro.tipo, item: { ...registro.itemOriginal } };
  statusSelecionado.value = registro.itemOriginal.status || 'Pendente';

  const urls = registro.tipo === 'Relatorio'
    ? [registro.itemOriginal.fotoUrl].filter(Boolean)
    : (registro.itemOriginal.fotosUrls || []).filter(Boolean);

  if (!urls.length) return;
  carregandoImagens.value = true;
  imagensDetalhe.value = await Promise.all(urls.map(async (url) => {
    try {
      const path = caminhoImagemApi(url);
      const resposta = await api.get(path, { responseType: 'blob' });
      return { path, url: URL.createObjectURL(resposta.data) };
    } catch {
      return { path: url, url: '' };
    }
  }));
  carregandoImagens.value = false;
}

function fecharDetalhes() {
  liberarImagens();
  detalhe.value = null;
}

async function salvarStatusOcorrencia() {
  if (!detalhe.value || detalhe.value.tipo !== 'Ocorrencia') return;
  atualizandoStatus.value = true;
  try {
    const id = detalhe.value.item.id;
    await api.patch(`/Ocorrencia/${id}/status`, { status: statusSelecionado.value });
    ocorrencias.value = ocorrencias.value.map((item) => item.id === id ? { ...item, status: statusSelecionado.value } : item);
    detalhe.value = { ...detalhe.value, item: { ...detalhe.value.item, status: statusSelecionado.value } };
  } catch (error) {
    alert(mensagemErro(error, 'Não foi possível atualizar o status da ocorrência.'));
  } finally {
    atualizandoStatus.value = false;
  }
}

onMounted(carregarDados);
onBeforeUnmount(liberarImagens);
</script>

<style scoped>
.records-page { gap: 0; }
.record-filters { display: flex; align-items: center; gap: 10px; margin-bottom: 18px; flex-wrap: wrap; }
.record-filters .search-box { flex: 1 1 280px; min-width: 220px; }
.date-filter { width: 145px; }
.records-panel { min-height: 260px; }
.description-cell { max-width: 320px; }
.description-cell small { max-width: 310px; white-space: normal; line-height: 1.4; }
.table-action { min-height: 32px; }
.record-type { display: inline-flex; align-items: center; border-radius: 20px; padding: 5px 9px; font-size: 11px; font-weight: 700; white-space: nowrap; }
.type-occurrence { color: #fbbf24; background: rgba(245,158,11,.12); }
.type-report { color: #5eead4; background: rgba(20,184,166,.12); }
.error-state { color: #fca5a5; }
.detail-modal { max-width: 760px; max-height: 90vh; overflow-y: auto; }
.detail-kicker { display: block; color: var(--cyan); font-size: 10px; font-weight: 800; letter-spacing: .8px; margin-bottom: 5px; }
.detail-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-bottom: 18px; }
.detail-grid > div { border: 1px solid rgba(69,90,120,.4); background: rgba(6,20,46,.56); border-radius: 9px; padding: 12px; min-width: 0; }
.detail-grid small, .detail-text small { display: block; color: var(--muted); font-size: 11px; margin-bottom: 5px; }
.detail-grid b { display: block; color: var(--text); font-size: 13px; overflow-wrap: anywhere; }
.detail-section { border-top: 1px solid rgba(69,90,120,.38); padding-top: 16px; margin-top: 16px; }
.two-columns { margin-bottom: 12px; }
.detail-text { margin-top: 12px; }
.detail-text p { color: #d7e4f7; font-size: 13px; line-height: 1.65; white-space: pre-wrap; overflow-wrap: anywhere; }
.status-editor { margin-top: 16px; }
.status-editor > label { display: block; color: var(--muted); font-size: 12px; font-weight: 700; margin-bottom: 7px; }
.status-editor-row { display: flex; gap: 10px; align-items: center; }
.status-editor-row select { flex: 1; }
.detail-section-heading { display: flex; justify-content: space-between; align-items: center; color: var(--text); font-size: 13px; margin-bottom: 10px; }
.detail-section-heading span { color: var(--muted); font-size: 11px; }
.image-loading { color: var(--muted); font-size: 12px; padding: 14px 0; }
.evidence-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
.evidence-item { min-height: 130px; border: 1px solid rgba(69,90,120,.4); border-radius: 9px; background: #06142e; overflow: hidden; display: grid; place-items: center; color: var(--muted); font-size: 11px; }
.evidence-item img { width: 100%; height: 160px; object-fit: cover; display: block; }
@media (max-width: 680px) {
  .detail-grid { grid-template-columns: 1fr; }
  .status-editor-row { flex-direction: column; align-items: stretch; }
  .date-filter { flex: 1 1 130px; width: auto; }
  .detail-modal { max-height: 94vh; padding: 18px; }
}
</style>
