# Alterações no front-end

- Cadastro integrado: o formulário de funcionários envia os dados de login junto com os dados do funcionário. A API cria os dois registros de forma atômica.
- Central de notificações: o sino da barra superior lista obras fora do prazo, instalações atrasadas ou agendadas para os próximos dois dias e ocorrências pendentes/em andamento para perfis administrativos. Atualiza automaticamente a cada minuto. Os avisos podem ser marcados como lidos individualmente ou em conjunto; a leitura é armazenada no navegador por usuário.
- Tema claro/escuro: botão na barra superior, com preferência salva no navegador.
- Manual do usuário: botão flutuante `?` nas telas de login e no sistema abre o manual em uma janela interna. O DOCX atualizado também pode ser baixado pelo modal em `public/manual/`.

## Executar

```bash
npm ci
npm run dev
```

Configure `VITE_API_URL` para apontar ao endereço da API em seu ambiente.
