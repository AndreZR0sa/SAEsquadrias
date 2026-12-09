<template>
  <main class="login-container">
    <!-- Lado esquerdo -->
    <section class="branding">
      <div class="branding-content">
        <h1>
          S.A<br />
          Esquadrias de<br />
          Alumínios
        </h1>

        <div class="branding-line"></div>

        <p>
          Qualidade e segurança<br />
          para o seu projeto
        </p>
      </div>
    </section>

    <!-- Lado direito -->
    <section class="login-area">
      <div class="login-box">
        <div class="login-header">
          <h2>Bem-Vindo <span>de Volta!</span></h2>
          <p>Entre com suas credenciais para continuar.</p>
        </div>

        <form class="login-form" @submit.prevent="handleLogin">
          <!-- Usuário -->
          <div class="input-group">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M20 21V19C20 16.79 18.21 15 16 15H8C5.79 15 4 16.79 4 19V21"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
              />
              <circle cx="12" cy="7" r="4" stroke="currentColor" stroke-width="1.8" />
            </svg>

            <input
              v-model.trim="form.usuario"
              type="text"
              id="usuario"
              name="usuario"
              placeholder="Usuário"
              required
            />
          </div>

          <!-- Senha -->
          <div class="input-group">
            <svg viewBox="0 0 24 24" fill="none">
              <rect
                x="4"
                y="10"
                width="16"
                height="12"
                rx="2"
                stroke="currentColor"
                stroke-width="1.8"
              />
              <path
                d="M7 10V7C7 4.24 9.24 2 12 2C14.76 2 17 4.24 17 7V10"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
              />
              <circle cx="12" cy="16" r="1.5" fill="currentColor" />
            </svg>

            <input
              v-model="form.senha"
              :type="showPassword ? 'text' : 'password'"
              id="senha"
              name="senha"
              placeholder="Senha"
              required
            />

            <button
              type="button"
              class="toggle-password"
              aria-label="Mostrar senha"
              @click="showPassword = !showPassword"
            >
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M2 12S5.5 5 12 5S22 12 22 12S18.5 19 12 19S2 12 2 12Z"
                  stroke="currentColor"
                  stroke-width="1.5"
                />
                <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.5" />
              </svg>
            </button>
          </div>

          <p v-if="errorMessage" class="login-error">{{ errorMessage }}</p>

          <!-- Entrar -->
          <button type="submit" class="btn-login" :disabled="loading">
            <span>{{ loading ? 'Entrando...' : 'Entrar' }}</span>

            <svg v-if="!loading" viewBox="0 0 24 24" fill="none">
              <path
                d="M5 12H19M19 12L12 5M19 12L12 19"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>
        </form>

        <!-- Links inferiores -->
        <div class="login-footer">
          <p>
            Não tem conta?
            <a href="#" @click.prevent="infoMessage = 'Solicite o cadastro ao setor de RH / Administração.'">
              Cadastre-se
            </a>
          </p>

          <a href="#" class="forgot-password" @click.prevent="infoMessage = 'Entre em contato com o suporte interno para redefinir sua senha.'">
            Esqueceu sua senha?
          </a>
        </div>

        <p v-if="infoMessage" class="login-info">{{ infoMessage }}</p>
      </div>
    </section>
  </main>

  <!-- Botão de ajuda -->
  <button
    class="help-button"
    title="Manual do usuário"
    aria-label="Abrir manual do usuário"
    @click="manualAberto = true"
  >
    ?
  </button>
  <ManualUsuario :aberto="manualAberto" @fechar="manualAberto = false" />
</template>

<script setup>
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import api from '../services/api';
import ManualUsuario from '../components/ManualUsuario.vue';

const router = useRouter();

const form = reactive({
  usuario: '',
  senha: ''
});

const showPassword = ref(false);
const loading = ref(false);
const errorMessage = ref('');
const infoMessage = ref('');
const manualAberto = ref(false);

async function handleLogin() {
  errorMessage.value = '';
  infoMessage.value = '';
  loading.value = true;

  try {
    // A API recebe LoginDto { Usuario, Senha }.
    const { data } = await api.post('/Auth/login', {
      usuario: form.usuario,
      senha: form.senha
    });

    // Suporta retorno { token, usuario } ou { token, nome, cargo }
    const token = data.token || data.Token || data.accessToken;
    if (!token) {
      throw new Error('Token não retornado pela API.');
    }

    localStorage.setItem('hovic_token', token);
    const perfil = data.perfil || data.Perfil || '';
    const cargosConhecidos = ['Montante', 'Administrativo', 'Vendedor'];
    const cargoRetornado = data.cargo || data.Cargo || '';
    const cargo = cargoRetornado || (cargosConhecidos.includes(perfil) ? perfil : '');

    localStorage.setItem(
      'hovic_user',
      JSON.stringify({
        nome: data.nome || data.Nome || form.usuario,
        perfil,
        cargo,
        equipe: data.equipe || data.Equipe || '',
        funcionarioId: data.funcionarioId || data.FuncionarioId || null,
        usuario: data.usuario || data.Usuario || form.usuario
      })
    );

    router.push('/dashboard');
  } catch (err) {
    errorMessage.value =
      (typeof err.response?.data === 'string' ? err.response.data : null) ||
      err.response?.data?.mensagem ||
      err.response?.data?.message ||
      'Usuário ou senha inválidos, ou servidor indisponível.';
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-container {
  display: flex;
  min-height: 100vh;
  width: 100%;
}

/* LADO ESQUERDO */
.branding {
  width: 33.7%;
  background-color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  border-right: 2px solid #59CED8;
}

.branding-content {
  width: 100%;
  text-align: center;
  padding: 20px;
}

.branding-content h1 {
  color: #07152f;
  font-size: clamp(36px, 4vw, 62px);
  font-weight: 800;
  line-height: 1.2;
  margin-bottom: 20px;
}

.branding-line {
  width: 85%;
  height: 2px;
  background-color: #45C8D8;
  margin: 0 auto 19px;
}

.branding-content p {
  color: #91a9cc;
  font-size: clamp(18px, 2vw, 28px);
  font-weight: 500;
  line-height: 1.25;
}

/* LADO DIREITO */
.login-area {
  width: 66.3%;
  background-color: #06142e;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 30px;
}

.login-box {
  width: 100%;
  max-width: 520px;
}

.login-header {
  margin: 5px 0 30px;
}

.login-header h2 {
  color: #ffffff;
  font-size: clamp(34px, 4.5vw, 60px);
  font-weight: 800;
  line-height: 1.1;
}

.login-header h2 span {
  color: #55c8d5;
}

.login-header p {
  color: #59CED8;
  font-size: 17px;
  font-weight: 600;
  margin-top: 7px;
}

/* FORMULÁRIO */
.login-form {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.input-group {
  height: 62px;
  width: 100%;
  display: flex;
  align-items: center;
  border: 1px solid #455a78;
  border-radius: 11px;
  background-color: #0a1931;
  padding: 0 16px;
  gap: 18px;
  transition: border-color 0.3s;
}

.input-group:focus-within {
  border-color: #59CED8;
}

.input-group > svg {
  width: 26px;
  height: 26px;
  color: #91a8c3;
  flex-shrink: 0;
}

.input-group input {
  width: 100%;
  height: 100%;
  background: transparent;
  border: none;
  outline: none;
  color: #ffffff;
  font-size: 18px;
  font-family: inherit;
}

.input-group input::placeholder {
  color: #96abc4;
  opacity: 1;
}

.toggle-password {
  background: transparent;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #91a8c3;
}

.toggle-password svg {
  width: 26px;
  height: 26px;
}

.login-error {
  color: #f1a6b8;
  background: rgba(176, 55, 85, 0.2);
  border: 1px solid #74354f;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 14px;
}

.login-info {
  margin-top: 14px;
  color: #93c5fd;
  background: #102e50;
  border: 1px solid #1d4c77;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 13px;
}

.btn-login {
  width: 100%;
  height: 62px;
  border: none;
  border-radius: 10px;
  background-color: #59CED8;
  color: #06142e;
  font-family: inherit;
  font-size: 26px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 18px;
  cursor: pointer;
  transition: filter 0.2s ease;
}

.btn-login:hover:not(:disabled) {
  filter: brightness(1.08);
}

.btn-login:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.btn-login svg {
  width: 28px;
  height: 28px;
}

.login-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16px;
  color: #96abc4;
  font-size: 13px;
  font-weight: 600;
}

.login-footer a {
  color: #55c8d5;
  text-decoration: none;
}

.login-footer a:hover {
  text-decoration: underline;
}

.help-button {
  position: fixed;
  bottom: 12px;
  right: 14px;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  border: 1px solid #455a78;
  background-color: #0a1931;
  color: #ffffff;
  font-size: 18px;
  font-weight: bold;
  cursor: pointer;
}

@media (max-width: 850px) {
  .login-container {
    flex-direction: column;
  }

  .branding {
    width: 100%;
    min-height: 200px;
    border-right: none;
    border-bottom: 2px solid #59CED8;
  }

  .login-area {
    width: 100%;
    flex: 1;
    padding: 35px 20px;
  }
}
</style>