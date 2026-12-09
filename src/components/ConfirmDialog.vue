<template>
  <div v-if="aberto" class="modal-backdrop confirm-backdrop" @click.self="$emit('cancelar')" @keydown.esc="$emit('cancelar')">
    <div class="modal-card confirm-card" role="alertdialog" aria-modal="true" :aria-label="titulo">
      <div class="confirm-icon" :class="{ danger: perigo }" aria-hidden="true">{{ perigo ? '⚠' : '?' }}</div>
      <h3>{{ titulo }}</h3>
      <p>{{ mensagem }}</p>
      <div class="modal-actions">
        <button type="button" class="btn-export" @click="$emit('cancelar')">{{ cancelarTexto }}</button>
        <button type="button" class="btn-primary" :class="{ 'btn-danger': perigo }" ref="botaoConfirmar" @click="$emit('confirmar')">{{ confirmarTexto }}</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { nextTick, ref, watch } from 'vue';

const props = defineProps({
  aberto: { type: Boolean, default: false },
  titulo: { type: String, default: 'Confirmar ação' },
  mensagem: { type: String, default: '' },
  confirmarTexto: { type: String, default: 'Confirmar' },
  cancelarTexto: { type: String, default: 'Voltar' },
  perigo: { type: Boolean, default: false }
});
defineEmits(['confirmar', 'cancelar']);

const botaoConfirmar = ref(null);
watch(() => props.aberto, async (aberto) => {
  if (aberto) { await nextTick(); botaoConfirmar.value?.focus(); }
});
</script>

<style scoped>
.confirm-backdrop { z-index: 1200; }
.confirm-card { max-width: 430px; text-align: center; }
.confirm-card h3 { margin: 10px 0 8px; font-size: 18px; }
.confirm-card p { color: var(--muted); font-size: 14px; line-height: 1.55; margin-bottom: 20px; }
.confirm-icon { width: 46px; height: 46px; margin: 0 auto; display: grid; place-items: center; border-radius: 50%; font-size: 22px; font-weight: 800; color: var(--cyan); background: rgba(89, 206, 216, .12); }
.confirm-icon.danger { color: #f59e0b; background: rgba(245, 158, 11, .14); }
.confirm-card .modal-actions { justify-content: center; }
.btn-danger { background: #dc2626; }
</style>
