import axios from 'axios';

const api = axios.create({
  // Ajuste a porta conforme o seu launchSettings.json da API ASP.NET Core
  baseURL: import.meta.env.VITE_API_URL || 'https://localhost:7145/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Intercepta toda requisição e anexa o token JWT salvo
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('hovic_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Intercepta respostas: se o token expirar (401), limpa e manda pro login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('hovic_token');
      localStorage.removeItem('hovic_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;