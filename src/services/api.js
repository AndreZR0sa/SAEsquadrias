import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://hovice-api-ffhghwaybuewh8e4.brazilsouth-01.azurewebsites.net/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('hovic_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isLoginRequest = error.config?.url?.toLowerCase().includes('/auth/login');

    if (status === 401 && !isLoginRequest) {
      localStorage.removeItem('hovic_token');
      localStorage.removeItem('hovic_user');
      if (window.location.pathname !== '/login') window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

export function mensagemErro(error, fallback = 'Não foi possível concluir a operação.') {
  const data = error?.response?.data;
  if (typeof data === 'string' && data.trim()) return data;
  if (data?.mensagem) return data.mensagem;
  if (data?.message) return data.message;
  if (data?.title) return data.title;
  if (error?.code === 'ERR_NETWORK') {
    return 'Não foi possível conectar à API. Verifique se o backend está iniciado e se o endereço HTTPS está correto.';
  }
  return fallback;
}

export default api;
