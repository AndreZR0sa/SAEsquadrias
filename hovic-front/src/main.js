import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import './assets/main.css'; // <-- Remove o "/styles" deste caminho

createApp(App).use(router).mount('#app');