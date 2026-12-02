<template>
  <section class="content access-denied-page">
    <div class="access-denied-card">
      <div class="access-denied-icon">🔒</div>
      <span class="breadcrumb">ACESSO RESTRITO</span>
      <h1>Você não tem acesso a esta tela</h1>
      <p>As telas disponíveis dependem do perfil de acesso da sua conta. Caso precise deste acesso, solicite a alteração à Administração.</p>
      <router-link to="/dashboard" class="btn-primary">Voltar ao Dashboard</router-link>
    </div>
  </section>
</template>

<style scoped>
.access-denied-page { justify-content: center; align-items: center; }
.access-denied-card { width: min(100%, 620px); padding: 38px; border: 1px solid rgba(89,206,216,.28); border-radius: 16px; background: rgba(10,25,49,.72); text-align: center; }
.access-denied-icon { font-size: 42px; margin-bottom: 16px; }
.access-denied-card h1 { margin: 10px 0; font-size: 25px; }
.access-denied-card p { color: var(--muted); line-height: 1.6; margin-bottom: 22px; }
.access-denied-card .btn-primary { text-decoration: none; justify-content: center; }
</style>
