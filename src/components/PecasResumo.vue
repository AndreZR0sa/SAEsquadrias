<template>
  <div class="pecas-resumo">
    <div v-if="carregando" class="empty-state">Carregando peças...</div>
    <div v-else-if="!pecas.length" class="empty-state">Nenhuma peça cadastrada para esta obra.</div>
    <div v-else class="table-wrap">
      <table>
        <thead><tr><th>PEÇA</th><th>MEDIDAS (L × A)</th><th>MATERIAL / COR</th><th>QTD.</th><th>STATUS</th></tr></thead>
        <tbody>
          <tr v-for="peca in pecas" :key="peca.id">
            <td><b>{{ peca.descricao }}</b><small>ID #{{ peca.id }}</small></td>
            <td>{{ formatarMedidas(peca) }}</td>
            <td>{{ descricaoMaterial(peca) }}</td>
            <td>{{ peca.quantidade }}</td>
            <td><em :class="peca.status === 'Instalada' ? 'done' : 'wait'">{{ peca.status }}</em></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { formatarMedidas, descricaoMaterial } from '../services/pecasExtras';

defineProps({ pecas: { type: Array, default: () => [] }, carregando: { type: Boolean, default: false } });
</script>
