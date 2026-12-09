# Alterações no front-end

- Funcionários: o cadastro do funcionário NÃO cria mais conta de login. A conta é criada à parte (botão “Criar conta”).
- Central de notificações: o sino da barra superior lista obras fora do prazo, instalações atrasadas ou agendadas para os próximos dois dias e ocorrências pendentes/em andamento para perfis administrativos. Atualiza automaticamente a cada minuto. Os avisos podem ser marcados como lidos individualmente ou em conjunto; a leitura é armazenada no navegador por usuário.
- Tema claro/escuro: botão na barra superior, com preferência salva no navegador e transição suave (0,35 s, desativada em prefers-reduced-motion).
- Manual do usuário: botão flutuante `?` nas telas de login e no sistema abre o manual em uma janela interna. O DOCX atualizado também pode ser baixado pelo modal em `public/manual/`.

## Executar

```bash
npm ci
npm run dev
```

Configure `VITE_API_URL` para apontar ao endereço da API em seu ambiente.

## Regras de processo (nova versão)

Fluxo exibido no topo das telas (`FluxoProcesso.vue`): Funcionários (vendedor, administrativo, montante) → Cliente/Construtora → Obra → Orçamento técnico → Equipe de campo → Instalação → Peças.

- Peças: nome, largura, altura (cm), tipo de material e cor (somente vidro), todos editáveis. O front envia `altura`, `largura`, `material` e `cor` à API e mantém uma cópia local (`services/pecasExtras.js`) enquanto o backend não devolver esses campos.
- Obras: botão “Ver peças” e confirmação ao marcar concluída/cancelada.
- Instalações: só podem ser criadas/concluídas se a obra tiver orçamento técnico (constante `EXIGIR_ORCAMENTO_APROVADO` define se basta existir ou se precisa estar aprovado); “Ver peças”; confirmação ao concluir/cancelar.
- Equipes de campo: apenas funcionários ativos com cargo Montante, com filtro por nome/matrícula/área e mínimo de 2 integrantes.
- Datas (`services/datas.js`): não é possível criar obras ou instalações com datas passadas (nem além de 10 anos no futuro); previsão ≥ início; hora de início não pode já ter passado quando a instalação é para hoje.
