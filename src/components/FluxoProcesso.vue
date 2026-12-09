<template>
  <nav class="fluxo" aria-label="Fluxo do processo">
    <div class="fluxo-titulo">Como funciona o processo</div>
    <ol>
      <li v-for="(etapa, i) in etapas" :key="etapa.chave" :class="{ atual: etapa.chave === atual, feita: i < indiceAtual }">
        <router-link v-if="etapa.rota" :to="etapa.rota" class="fluxo-etapa" :title="etapa.dica">
          <span class="fluxo-num">{{ i + 1 }}</span><span class="fluxo-nome">{{ etapa.nome }}</span>
        </router-link>
        <span v-else class="fluxo-etapa" :title="etapa.dica"><span class="fluxo-num">{{ i + 1 }}</span><span class="fluxo-nome">{{ etapa.nome }}</span></span>
      </li>
    </ol>
    <p v-if="dica" class="fluxo-dica">{{ dica }}</p>
  </nav>
</template>

<script setup>
import { computed } from 'vue';
import { obterUsuarioAtual, possuiAcesso } from '../services/permissoes';

const props = defineProps({ atual: { type: String, required: true }, dica: { type: String, default: '' } });

const usuario = obterUsuarioAtual();
const definicao = [
  { chave: 'funcionarios', nome: 'Funcionários', tela: 'funcionarios', rota: '/funcionarios', dica: 'Cadastre vendedores, administrativos e montantes (a conta de login é criada à parte).' },
  { chave: 'clientes', nome: 'Cliente / Construtora', tela: 'clientes', rota: '/clientes', dica: 'Cadastre o cliente ou a construtora.' },
  { chave: 'obras', nome: 'Obra', tela: 'prazos', rota: '/prazos', dica: 'Crie a obra vinculada ao cliente e a um vendedor.' },
  { chave: 'orcamentos', nome: 'Orçamento técnico', tela: 'orcamentos', rota: '/orcamentos', dica: 'Obrigatório antes de criar a instalação.' },
  { chave: 'equipes', nome: 'Equipe de campo', tela: 'instalacoes', rota: '/instalacoes', dica: 'Mínimo de 2 montantes por equipe.' },
  { chave: 'instalacoes', nome: 'Instalação', tela: 'instalacoes', rota: '/instalacoes', dica: 'Exige obra com orçamento técnico e uma equipe de campo.' },
  { chave: 'pecas', nome: 'Peças', tela: 'pecas', rota: '/pecas', dica: 'Cadastre as peças com medidas e material.' }
];

const etapas = computed(() => definicao.map((e) => ({ ...e, rota: possuiAcesso(e.tela, usuario) ? e.rota : null })));
const indiceAtual = computed(() => definicao.findIndex((e) => e.chave === props.atual));
</script>

<style scoped>
.fluxo { margin-bottom: 18px; padding: 12px 14px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface-soft); }
.fluxo-titulo { margin-bottom: 8px; color: var(--muted); font-size: 10px; font-weight: 800; letter-spacing: .8px; text-transform: uppercase; }
ol { list-style: none; display: flex; flex-wrap: wrap; gap: 6px; }
li { display: flex; }
.fluxo-etapa { display: inline-flex; align-items: center; gap: 7px; padding: 6px 10px; border: 1px solid var(--border); border-radius: 999px; color: var(--muted); font-size: 12px; font-weight: 600; text-decoration: none; transition: border-color .2s ease, background-color .2s ease, color .2s ease; }
a.fluxo-etapa:hover { border-color: var(--cyan); color: var(--text); }
.fluxo-num { width: 20px; height: 20px; display: grid; place-items: center; border-radius: 50%; background: rgba(148, 163, 184, .2); font-size: 11px; font-weight: 800; }
li.feita .fluxo-etapa { color: var(--text); }
li.feita .fluxo-num { background: rgba(16, 185, 129, .25); }
li.atual .fluxo-etapa { color: #fff; border-color: var(--active); background: var(--active); }
li.atual .fluxo-num { background: rgba(255, 255, 255, .25); }
.fluxo-dica { margin-top: 9px; color: var(--muted); font-size: 12px; line-height: 1.5; }
@media (max-width: 680px) { .fluxo-nome { font-size: 11px; } }
</style>
