# HOVICEsquadrias — integração Front-end e API

Este pacote reúne o projeto Vue 3 e a API ASP.NET Core com controle de acesso por perfil.

## Perfis e permissões

O campo `Usuarios.Perfil` é a origem do perfil de autorização. O vínculo `FuncionarioId` é opcional para autenticar e acessar o sistema.

| Tela | Admin | Montante | Administrativo | Vendedor |
|---|---:|---:|---:|---:|
| Dashboard | Sim | Sim | Sim | Sim |
| Peças da Obra | Sim | Sim | Sim | Não |
| Controle de Prazos & Fábrica | Sim | Sim | Sim | Sim |
| Instalações & Campo | Sim | Sim | Sim | Não |
| Clientes | Sim | Não | Sim | Sim |
| Funcionários | Sim | Não | Sim | Não |
| Relatórios e Ocorrências | Sim | Não | Sim | Não |
| Orçamentos Técnicos | Sim | Não | Sim | Sim |

`Admin` é uma role independente dos cargos operacionais. Ela não equivale a `Administrativo`, não exige funcionário vinculado e passa por todas as políticas de autorização da API e todas as permissões de telas do front-end.

Para os demais usuários, o front-end mostra apenas as telas permitidas e o back-end continua conferindo as políticas específicas dos endpoints. O login não consulta o cargo do funcionário para autorizar a conta: usa o perfil salvo em `Usuarios.Perfil`. Se houver funcionário associado, sua equipe é carregada apenas como informação complementar para operações que exigem `Equipe=Campo`.

Uma conta sem perfil operacional definido ainda consegue autenticar. Como não possui permissões operacionais, não recebe acesso às telas restritas; a conta genérica criada em `/api/Auth/cadastro` permanece com perfil `Funcionario`.

## Criar a primeira conta Admin

A criação inicial do Admin é feita uma única vez, sem funcionário vinculado e sem deixar uma rota aberta para qualquer pessoa se promover a Admin.

1. Na pasta `HOVICEsquadrias.Api`, configure uma chave secreta usando User Secrets:

```bash
dotnet user-secrets set "Admin:ChaveCadastro" "COLOQUE_UMA_CHAVE_FORTE_E_TEMPORARIA"
```

2. Inicie a API e envie `POST /api/Auth/cadastro-admin` com o cabeçalho `X-Admin-Bootstrap-Key` contendo a mesma chave e o corpo:

```json
{
  "nome": "Administrador de Teste",
  "usuario": "admin",
  "senha": "SENHA_FORTE"
}
```

3. Entre no front-end usando essa conta. O perfil retornado será `Admin`, sem `Cargo` operacional e com `FuncionarioId` nulo.

O endpoint deixa de criar novas contas Admin assim que a primeira é cadastrada. Não coloque a chave em arquivos versionados, não use a senha do exemplo e remova/rotacione a chave de bootstrap após a criação.

## Criar contas dos cargos operacionais

As contas vinculadas a funcionários podem ser criadas diretamente no cadastro integrado `POST /api/Funcionario`, enviando `criarConta: true`, `usuarioLogin`, `senha` e `confirmarSenha` junto dos dados do funcionário. A API grava funcionário e conta em uma única transação: se a criação da conta falhar, o cadastro do funcionário também é revertido. A senha inicial deve ter pelo menos 8 caracteres.

Também é possível criar uma conta posteriormente em `POST /api/Funcionario/{id}/conta`. Em ambos os fluxos, o perfil recebe o cargo do funcionário (`Montante`, `Administrativo` ou `Vendedor`). Ao editar o cargo do funcionário, o perfil da conta vinculada é sincronizado.

O endpoint genérico `POST /api/Auth/cadastro` cria perfil `Funcionario`, sem vínculo e sem permissões operacionais. Ele não permite que um usuário escolha para si mesmo um cargo ou o perfil Admin.

Se existem contas antigas vinculadas que ainda possuem `Perfil = 'Funcionario'`, confira os dados e, se estiverem corretos, execute o script `scripts/AtualizarPerfilContasVinculadas.sql`. O script só sincroniza essas contas genéricas com o cargo do funcionário já associado.


## Cadastro integrado e recursos da interface

Exemplo do corpo para criar funcionário e conta no mesmo pedido (`POST /api/Funcionario`):

```json
{
  "nome": "Nome do colaborador",
  "matricula": "MAT-001",
  "cargo": "Montante",
  "equipe": "Produção",
  "criarConta": true,
  "usuarioLogin": "colaborador",
  "senha": "SENHA_FORTE_DE_8+",
  "confirmarSenha": "SENHA_FORTE_DE_8+"
}
```

- **Notificações:** o front-end consulta a API ao abrir a aplicação e a cada 60 segundos. O sino reúne obras com previsão vencida, instalações atrasadas ou agendadas para os próximos dois dias e, para Admin/Administrativo, ocorrências pendentes ou em andamento. É possível marcar avisos individualmente ou todos como lidos. O estado de leitura fica salvo no navegador, por usuário.
- **Tema claro/escuro:** a escolha fica salva em `localStorage` e permanece após sair e entrar novamente no mesmo navegador.
- **Manual do usuário:** o botão flutuante `?` abre o manual dentro da aplicação. O manual completo também pode ser baixado em DOCX pelo próprio modal.

As notificações são atualizadas por consulta periódica aos dados existentes; não dependem de WebSocket, push do navegador ou de uma tabela de notificações no banco.

## Autorização na API

As políticas `GerenciarFuncionarios`, `CargoAdministrativo`, `CargoAdministrativoOuVendedor`, `CargoMontanteOuAdministrativo`, `CargoOperacional` e `EquipeCampo` reconhecem a role `Admin` como acesso total. Para os outros perfis, cada política mantém a matriz de permissões definida para o cargo ou equipe.

O JWT contém a role/perfil e, quando aplicável, as claims `Cargo`, `Equipe` e `FuncionarioId`. Nenhum funcionário é obrigatório para emitir o token.

## Banco de dados

Não é necessária migration para estas alterações. `Perfil` já existe em `Usuarios`, e `FuncionarioId` continua opcional. A criação da conta Admin grava `FuncionarioId = NULL`.

A API enviada também contém a migration `20261202163723_conta`, que adiciona o relacionamento opcional `Usuarios.FuncionarioId`. Se ainda não estiver aplicada no banco utilizado, faça backup e execute, na pasta da API:

```bash
dotnet ef database update
```

## Executar os projetos

### API

Confira a connection string e as configurações `Jwt:Key`, `Jwt:Issuer` e `Jwt:Audience` nos segredos/configuração local. Não publique a chave JWT nem a chave de bootstrap.

```bash
dotnet restore
dotnet build
dotnet run
```

### Front-end

Na pasta `SAEsquadrias-Frontend`:

```bash
npm ci
npm run dev
```

O endereço da API fica na variável `VITE_API_URL` (por exemplo, `https://localhost:7199/api`). Ajuste conforme a porta local da API.

## Atualização de sessão

Depois de substituir os arquivos, reinicie a API, faça logout no front-end e entre novamente para receber o novo JWT e os dados de `Perfil`.
