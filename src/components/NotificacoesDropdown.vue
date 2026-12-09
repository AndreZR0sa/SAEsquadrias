<template>
  <div class="notification-wrap">
    <button
      class="notif-btn"
      type="button"
      title="Notificações"
      aria-label="Abrir notificações"
      :aria-expanded="aberto"
      @click="aberto = !aberto"
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M10 21h4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
      </svg>
      <span v-if="naoLidas > 0" class="notif-count">{{ naoLidas > 99 ? '99+' : naoLidas }}</span>
    </button>

    <section v-if="aberto" class="notification-panel" aria-label="Central de notificações">
      <header class="notification-heading">
        <div>
          <strong>Notificações</strong>
          <small>{{ naoLidas }} não {{ naoLidas === 1 ? 'lida' : 'lidas' }}</small>
        </div>
        <button
          type="button"
          class="notification-mark-all"
          :disabled="naoLidas === 0"
          @click="marcarTodasComoLidas"
        >
          Marcar todas como lidas
        </button>
      </header>

      <div v-if="carregando && itens.length === 0" class="notification-empty">
        Consultando atualizações...
      </div>
      <div v-else-if="erroConsulta && itens.length === 0" class="notification-empty">
        Não foi possível consultar as notificações. Verifique sua conexão com o sistema.
        <button type="button" @click="carregarNotificacoes">Tentar novamente</button>
      </div>
      <div v-else-if="itens.length === 0" class="notification-empty">
        Tudo em dia! Não há notificações no momento.
      </div>

      <div v-else class="notification-list">
        <button
          v-for="item in itens"
          :key="item.id"
          type="button"
          class="notification-item"
          :class="[{ 'is-read': lidas.includes(item.id) }, `notification-${item.tipo}`]"
          @click="abrirItem(item)"
        >
          <span class="notification-symbol" aria-hidden="true">{{ iconeTipo(item.tipo) }}</span>
          <span class="notification-copy">
            <strong>{{ item.titulo }}</strong>
            <span>{{ item.descricao }}</span>
            <small>{{ item.data }}</small>
          </span>
          <i v-if="!lidas.includes(item.id)" class="notification-unread-dot" aria-label="Não lida"></i>
        </button>
      </div>

      <footer class="notification-footer">
        <span>{{ erroConsulta ? 'Atualização parcial: alguns avisos indisponíveis' : 'Atualização automática a cada minuto' }}</span>
        <button type="button" title="Atualizar notificações" @click="carregarNotificacoes">↻</button>
      </footer>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import api from '../services/api';
import { obterUsuarioAtual, possuiAcesso } from '../services/permissoes';

const router = useRouter();
const usuario = obterUsuarioAtual();
const aberto = ref(false);
const carregando = ref(false);
const erroConsulta = ref(false);
const itens = ref([]);
const lidas = ref(carregarLidas());
let intervalo = null;

const chaveLeitura = `hovic_notificacoes_lidas_${usuario.usuario || usuario.funcionarioId || usuario.perfil || 'usuario'}`;
const naoLidas = computed(() => itens.value.filter((item) => !lidas.value.includes(item.id)).length);

function carregarLidas() {
  try {
    const chave = `hovic_notificacoes_lidas_${usuario?.usuario || usuario?.funcionarioId || usuario?.perfil || 'usuario'}`;
    const valores = JSON.parse(localStorage.getItem(chave) || '[]');
    return Array.isArray(valores) ? valores : [];
  } catch {
    return [];
  }
}

function salvarLidas() {
  try {
    localStorage.setItem(chaveLeitura, JSON.stringify(lidas.value.slice(-500)));
  } catch {
    // As notificações continuam funcionando durante a sessão mesmo sem armazenamento local.
  }
}

function dataHoje() {
  const agora = new Date();
  return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;
}

function formatarData(valor) {
  if (!valor) return 'Data não informada';
  const parte = String(valor).slice(0, 10);
  const [ano, mes, dia] = parte.split('-');
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : parte;
}

function criarItens(obras, instalacoes, ocorrencias) {
  const hoje = dataHoje();
  const limite = new Date(`${hoje}T00:00:00`);
  limite.setDate(limite.getDate() + 2);
  const limiteString = `${limite.getFullYear()}-${String(limite.getMonth() + 1).padStart(2, '0')}-${String(limite.getDate()).padStart(2, '0')}`;
  const resultado = [];

  obras.forEach((obra) => {
    const prazo = String(obra.previsaoConclusao || '').slice(0, 10);
    if (prazo && prazo < hoje && !['Concluida', 'Cancelada'].includes(obra.status)) {
      resultado.push({
        id: `obra-atrasada-${obra.id}-${prazo}`,
        tipo: 'alerta',
        titulo: 'Obra fora do prazo',
        descricao: `${obra.nome || `Obra #${obra.id}`} · previsão ${formatarData(prazo)}.`,
        data: `Prazo vencido em ${formatarData(prazo)}`,
        caminho: '/prazos',
        dataOrdenacao: prazo
      });
    }
  });

  instalacoes.forEach((instalacao) => {
    const data = String(instalacao.dataInstalacao || '').slice(0, 10);
    if (!data || ['Concluida', 'Cancelada'].includes(instalacao.status)) return;

    if (data < hoje) {
      resultado.push({
        id: `instalacao-atrasada-${instalacao.id}-${data}`,
        tipo: 'alerta',
        titulo: 'Instalação atrasada',
        descricao: `${instalacao.nomeObra || `Obra #${instalacao.obraId}`} · ${instalacao.nomeEquipe || 'Equipe não informada'}.`,
        data: `Agendada para ${formatarData(data)}`,
        caminho: '/instalacoes',
        dataOrdenacao: data
      });
    } else if (data <= limiteString && instalacao.status === 'Agendada') {
      resultado.push({
        id: `instalacao-proxima-${instalacao.id}-${data}`,
        tipo: 'lembrete',
        titulo: 'Instalação próxima',
        descricao: `${instalacao.nomeObra || `Obra #${instalacao.obraId}`} · ${instalacao.nomeEquipe || 'Equipe não informada'}.`,
        data: `Agendada para ${formatarData(data)}`,
        caminho: '/instalacoes',
        dataOrdenacao: data
      });
    }
  });

  ocorrencias.forEach((ocorrencia) => {
    if (['Pendente', 'EmAndamento'].includes(ocorrencia.status)) {
      resultado.push({
        id: `ocorrencia-${ocorrencia.id}-${ocorrencia.status}`,
        tipo: 'pendencia',
        titulo: 'Ocorrência aguardando tratamento',
        descricao: `${ocorrencia.nomeObra || `Obra #${ocorrencia.obraId}`} · ${ocorrencia.tipo || 'Ocorrência'}.`,
        data: `${ocorrencia.nomeFuncionario || 'Responsável não informado'} · ${formatarData(ocorrencia.dataOcorrencia)}`,
        caminho: '/relatorios-ocorrencias',
        dataOrdenacao: String(ocorrencia.dataOcorrencia || '')
      });
    }
  });

  const prioridade = { alerta: 0, pendencia: 1, lembrete: 2 };
  return resultado
    .sort((a, b) => prioridade[a.tipo] - prioridade[b.tipo] || String(a.dataOrdenacao || '').localeCompare(String(b.dataOrdenacao || '')))
    .slice(0, 40);
}

async function carregarNotificacoes() {
  carregando.value = true;
  erroConsulta.value = false;
  const podeVerOcorrencias = possuiAcesso('relatoriosOcorrencias', usuario);
  const requisicoes = [api.get('/Obra'), api.get('/Instalacao')];
  if (podeVerOcorrencias) requisicoes.push(api.get('/Ocorrencia'));

  try {
    const resultados = await Promise.allSettled(requisicoes);
    const obras = resultados[0].status === 'fulfilled' && Array.isArray(resultados[0].value.data)
      ? resultados[0].value.data : [];
    const instalacoes = resultados[1].status === 'fulfilled' && Array.isArray(resultados[1].value.data)
      ? resultados[1].value.data : [];
    const ocorrenciasResultado = podeVerOcorrencias ? resultados[2] : null;
    const ocorrencias = ocorrenciasResultado?.status === 'fulfilled' && Array.isArray(ocorrenciasResultado.value.data)
      ? ocorrenciasResultado.value.data : [];

    erroConsulta.value = resultados.some((resultado) => resultado.status === 'rejected');
    itens.value = criarItens(obras, instalacoes, ocorrencias);
  } catch {
    erroConsulta.value = true;
  } finally {
    carregando.value = false;
  }
}

function marcarTodasComoLidas() {
  lidas.value = [...new Set([...lidas.value, ...itens.value.map((item) => item.id)])];
  salvarLidas();
}

function abrirItem(item) {
  if (!lidas.value.includes(item.id)) {
    lidas.value = [...lidas.value, item.id];
    salvarLidas();
  }
  aberto.value = false;
  router.push(item.caminho);
}

function iconeTipo(tipo) {
  return tipo === 'alerta' ? '!' : tipo === 'pendencia' ? '◇' : '◷';
}

onMounted(() => {
  carregarNotificacoes();
  intervalo = window.setInterval(carregarNotificacoes, 60000);
});

onUnmounted(() => {
  if (intervalo) window.clearInterval(intervalo);
});
</script>

<style scoped>
.notification-wrap { position: relative; }
.notif-btn { position: relative; flex: 0 0 40px; }
.notif-btn svg { width: 19px; height: 19px; }
.notif-count { position: absolute; top: -7px; right: -7px; min-width: 19px; height: 19px; padding: 0 4px; border: 2px solid var(--page); border-radius: 20px; background: #dc5364; color: #fff; display: grid; place-items: center; font-size: 10px; font-weight: 800; letter-spacing: 0; }
.notification-panel { position: absolute; z-index: 1100; top: calc(100% + 12px); right: 0; width: min(410px, calc(100vw - 24px)); max-height: min(560px, calc(100vh - 100px)); display: flex; flex-direction: column; overflow: hidden; color: var(--text); background: var(--surface-strong, #0a1931); border: 1px solid var(--border); border-radius: 13px; box-shadow: 0 18px 50px rgba(0,0,0,.28); letter-spacing: 0; }
.notification-heading { flex: 0 0 auto; display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 16px; border-bottom: 1px solid var(--border); }
.notification-heading strong, .notification-heading small { display: block; }
.notification-heading strong { font-size: 15px; }
.notification-heading small { margin-top: 3px; color: var(--muted); font-size: 12px; }
.notification-mark-all { border: 0; background: transparent; color: var(--cyan); cursor: pointer; font: inherit; font-size: 11px; font-weight: 600; white-space: nowrap; }
.notification-mark-all:disabled { opacity: .4; cursor: default; }
.notification-list { overflow-y: auto; }
.notification-item { width: 100%; min-height: 76px; padding: 13px 15px; display: flex; align-items: flex-start; gap: 11px; text-align: left; border: 0; border-bottom: 1px solid rgba(120,140,165,.18); background: transparent; color: inherit; cursor: pointer; }
.notification-item:hover { background: rgba(89,206,216,.08); }
.notification-item.is-read { opacity: .62; }
.notification-symbol { width: 28px; height: 28px; flex: 0 0 28px; display: grid; place-items: center; border-radius: 9px; background: rgba(245,158,11,.16); color: #fbbf24; font-size: 17px; font-weight: 800; }
.notification-pendencia .notification-symbol { background: rgba(59,130,246,.16); color: #60a5fa; }
.notification-lembrete .notification-symbol { background: rgba(16,185,129,.15); color: #34d399; }
.notification-copy { min-width: 0; flex: 1; display: grid; gap: 4px; }
.notification-copy strong { color: var(--text); font-size: 12px; line-height: 1.3; }
.notification-copy span { color: var(--muted); font-size: 12px; line-height: 1.4; }
.notification-copy small { color: var(--muted); font-size: 10px; }
.notification-unread-dot { width: 7px; height: 7px; flex: 0 0 7px; margin-top: 5px; border-radius: 50%; background: #dc5364; }
.notification-empty { padding: 28px 22px; text-align: center; color: var(--muted); font-size: 12px; line-height: 1.6; }
.notification-empty button { display: block; margin: 10px auto 0; border: 0; background: transparent; color: var(--cyan); font: inherit; font-weight: 700; cursor: pointer; }
.notification-footer { display: flex; align-items: center; justify-content: space-between; padding: 9px 14px; border-top: 1px solid var(--border); color: var(--muted); font-size: 10px; }
.notification-footer button { width: 26px; height: 26px; border: 1px solid var(--border); border-radius: 7px; background: transparent; color: inherit; font-size: 17px; cursor: pointer; }

:global(:root[data-theme="light"]) .notification-panel { background: #fff; box-shadow: 0 18px 50px rgba(15,23,42,.16); }
:global(:root[data-theme="light"]) .notification-item { border-color: #e7edf5; }
:global(:root[data-theme="light"]) .notification-heading,
:global(:root[data-theme="light"]) .notification-footer { border-color: #e1e8f0; }
</style>
