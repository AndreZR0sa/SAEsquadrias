<template>
  <div v-if="aberto" class="manual-backdrop" @click.self="$emit('fechar')">
    <section class="manual-dialog" role="dialog" aria-modal="true" aria-labelledby="manual-title">
      <header class="manual-header">
        <div class="manual-title-wrap">
          <span class="manual-eyebrow">S.A. ESQUADRIAS · HOVICEsquadrias</span>
          <h2 id="manual-title">Manual do Usuário</h2>
          <p>Guia de operação das telas, cadastros e fluxos de trabalho do sistema.</p>
        </div>
        <button class="manual-close" type="button" aria-label="Fechar manual" @click="$emit('fechar')">×</button>
      </header>

      <div class="manual-body">
        <section class="manual-intro">
          <strong>Como usar este manual</strong>
          <p>Abra os tópicos abaixo para consultar as orientações de cada módulo. Os módulos exibidos no menu dependem do perfil da conta autenticada.</p>
        </section>

        <details open>
          <summary>1. Perfis de acesso e módulos visíveis</summary>
          <div class="manual-section-content">
            <p>O menu lateral adapta-se automaticamente ao perfil de acesso.</p>
            <div class="manual-table-wrap">
              <table class="manual-access-table">
                <thead><tr><th>Módulo</th><th>Admin</th><th>Montante</th><th>Administrativo</th><th>Vendedor</th></tr></thead>
                <tbody>
                  <tr v-for="linha in permissoes" :key="linha.nome">
                    <th>{{ linha.nome }}</th><td v-for="(valor, indice) in linha.valores" :key="indice">{{ valor ? 'Sim' : 'Não' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p class="manual-note">Ao ter o cargo ou perfil alterado, saia pelo botão no rodapé do menu lateral e entre novamente para atualizar as permissões. Acesso direto a um módulo não autorizado leva à tela Acesso Restrito.</p>
          </div>
        </details>

        <details>
          <summary>2. Login e navegação</summary>
          <div class="manual-section-content">
            <ol>
              <li>Acesse o endereço web do sistema pelo navegador.</li>
              <li>Informe usuário e senha na tela de Login. Use o ícone de olho para conferir a senha digitada.</li>
              <li>Clique em <b>Entrar</b>. Com credenciais válidas, o sistema abre o Dashboard Geral.</li>
            </ol>
            <p><b>Menu lateral:</b> reúne a marca, os módulos liberados ao perfil, os dados do usuário e a opção de sair.</p>
            <p><b>Barra superior:</b> identifica o sistema, apresenta notificações, permite alternar o tema claro/escuro e mostra o perfil ativo.</p>
            <p><b>Sessão:</b> quando a autenticação expira, o sistema desconecta e solicita novo login.</p>
          </div>
        </details>

        <details>
          <summary>3. Dashboard Geral</summary>
          <div class="manual-section-content">
            <p>É a página inicial após o login e apresenta uma visão resumida da operação.</p>
            <ul>
              <li><b>Obras em Produção:</b> quantidade de obras iniciadas.</li>
              <li><b>Instalações Agendadas:</b> serviços aguardando execução.</li>
              <li><b>Instalações Atrasadas:</b> serviços com data anterior ao dia atual que não foram concluídos ou cancelados.</li>
              <li><b>Obras Recentes:</b> exibe as obras cadastradas mais recentemente.</li>
            </ul>
            <p>Use <b>Atualizar Dados</b> para recarregar as informações. Perfis autorizados podem abrir uma nova obra ou acessar o controle de prazos pela tabela.</p>
          </div>
        </details>

        <details>
          <summary>4. Clientes</summary>
          <div class="manual-section-content">
            <p>Use a busca para localizar clientes por nome ou empreendimento e o filtro para alternar entre Cliente e Construtora.</p>
            <p>Para cadastrar, clique em <b>Novo Cliente</b>, informe nome/razão social, empreendimento (opcional), segmento e vendedor responsável ativo. Ao selecionar Construtora, será exibida a opção de construtora homologada.</p>
            <p>Clientes vinculados a obras devem ser inativados, e não excluídos, para preservar o histórico. É necessário existir ao menos um funcionário ativo com cargo Vendedor.</p>
          </div>
        </details>

        <details>
          <summary>5. Funcionários e contas de acesso</summary>
          <div class="manual-section-content">
            <p>Módulo disponível para Admin e Administrativo. Pesquise por nome ou matrícula e filtre por cargo.</p>
            <p>Em <b>Novo Funcionário</b>, informe nome completo, matrícula única, cargo e equipe. O cadastro do funcionário não cria login: a conta de acesso é uma etapa separada. A senha deve ter pelo menos 8 caracteres e o perfil será associado ao cargo selecionado.</p>
            <p>Na coluna Ações, use <b>Criar conta</b> para vincular um login ao funcionário já cadastrado ou <b>Trocar senha</b> para redefinir o acesso. Ao inativar um funcionário, a conta vinculada também é bloqueada.</p>
          </div>
        </details>

        <details>
          <summary>6. Orçamentos Técnicos</summary>
          <div class="manual-section-content">
            <p>Permite controlar propostas comerciais, realizar a conferência técnica e respeitar o limite de desconto.</p>
            <ul>
              <li>O orçamento técnico é obrigatório antes de criar ou concluir uma instalação da obra. Crie ou edite um orçamento informando número, projeto, cliente, obra, valor total e desconto.</li>
              <li>O checklist técnico exige cinco conferências: Medidas, Materiais, Projeto, Valores e Prazos.</li>
              <li>O botão Aprovar só é liberado quando o checklist atingir 5/5.</li>
              <li>O desconto não pode ultrapassar o teto configurado pelo perfil Administrativo ou Admin.</li>
              <li>Orçamentos aprovados ficam bloqueados para edição. Use Exportar CSV para baixar a carteira.</li>
            </ul>
          </div>
        </details>

        <details>
          <summary>7. Controle de Prazos e Fábrica (Obras)</summary>
          <div class="manual-section-content">
            <p>Para cadastrar uma obra, informe nome, endereço, região, data de início, previsão de conclusão, cliente ativo e vendedor ativo. Não é possível usar datas passadas e a previsão deve ser igual ou posterior à data de início. Use <b>Ver peças</b> para consultar as peças da obra.</p>
            <p>O status pode ser Pendente, Em produção, Concluída ou Cancelada. Ao marcar uma obra como concluída ou cancelada, o sistema pede confirmação; depois disso ela fica bloqueada para novas alterações.</p>
          </div>
        </details>

        <details>
          <summary>8. Peças das Obras</summary>
          <div class="manual-section-content">
            <p>Cadastre cada peça informando nome, largura e altura (cm), tipo de material (e a cor, quando for vidro), quantidade e a obra ativa vinculada. Use Editar para ajustar essas informações.</p>
            <p>Atualize o andamento com <b>Marcar instalada</b> ou <b>Marcar pendente</b>. Os indicadores apresentam registros e quantidades pendentes/instaladas.</p>
          </div>
        </details>

        <details>
          <summary>9. Instalações e Campo</summary>
          <div class="manual-section-content">
            <p>Cadastre equipes de campo com nome e pelo menos 2 funcionários ativos com cargo Montante (há filtro por nome/matrícula e área). Para agendar, a obra precisa ter orçamento técnico; selecione obra, equipe ativa, data (hoje ou futura), horários e observações. Use <b>Ver peças</b> para consultar as peças da obra.</p>
            <p>O sistema impede conflitos de horário para a mesma equipe. Durante a execução, use <b>Iniciar</b>, <b>Concluir</b> ou <b>Cancelar</b>; concluir e cancelar pedem confirmação, e concluir exige orçamento técnico da obra.</p>
          </div>
        </details>

        <details>
          <summary>10. Relatórios e Ocorrências</summary>
          <div class="manual-section-content">
            <p>Combine busca por obra, funcionário ou descrição com filtros por tipo de registro, status e intervalo de datas.</p>
            <p>Use <b>Visualizar</b> para abrir detalhes, observações e fotos. Em ocorrências, altere a situação para Pendente, Em andamento, Resolvida ou Cancelada e salve o status.</p>
          </div>
        </details>

        <details>
          <summary>11. Documentos, impressão e solução de problemas</summary>
          <div class="manual-section-content">
            <p>Nas telas de Peças, Controle de Prazos, Instalações e Relatórios/Ocorrências, aplique os filtros antes de clicar em <b>Gerar documento</b>. A nova aba abre um documento A4 paisagem, que pode ser impresso, salvo como PDF ou baixado em HTML.</p>
            <p>Se a nova aba não abrir, autorize pop-ups para o endereço do sistema e tente novamente.</p>
            <div class="manual-faq">
              <p><b>Não vejo um módulo no menu:</b> solicite à Administração a revisão do cargo/perfil e entre novamente.</p>
              <p><b>O botão Aprovar está desabilitado:</b> complete e salve as cinco conferências técnicas.</p>
              <p><b>O desconto é recusado:</b> reduza o percentual ou solicite ao Administrativo a revisão do teto.</p>
              <p><b>Erro de conexão com a API:</b> verifique a conexão com a internet e tente novamente; se persistir, acione o suporte.</p>
              <p><b>Obra ou instalação não pode ser editada:</b> registros concluídos ou cancelados são bloqueados para preservar o histórico.</p>
            </div>
          </div>
        </details>
      </div>

      <footer class="manual-footer">
        <span>Manual do Usuário · Front-end · v1.0 · Dezembro/2026</span>
        <a href="/manual/Manual_Usuario_Frontend_SAEsquadrias.docx" download>⇩ Baixar manual completo</a>
      </footer>
    </section>
  </div>
</template>

<script setup>
defineProps({ aberto: { type: Boolean, default: false } });
defineEmits(['fechar']);

const permissoes = [
  { nome: 'Dashboard Geral', valores: [true, true, true, true] },
  { nome: 'Peças da Obra', valores: [true, true, true, false] },
  { nome: 'Orçamentos Técnicos', valores: [true, false, true, true] },
  { nome: 'Controle de Prazos & Fábrica', valores: [true, true, true, true] },
  { nome: 'Instalações & Campo', valores: [true, true, true, false] },
  { nome: 'Clientes', valores: [true, false, true, true] },
  { nome: 'Funcionários', valores: [true, false, true, false] },
  { nome: 'Relatórios e Ocorrências', valores: [true, false, true, false] }
];
</script>

<style scoped>
.manual-backdrop { position: fixed; inset: 0; z-index: 1200; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgba(3,10,24,.78); backdrop-filter: blur(5px); }
.manual-dialog { width: min(900px, 100%); max-height: min(90vh, 900px); display: flex; flex-direction: column; overflow: hidden; border: 1px solid rgba(89,206,216,.38); border-radius: 16px; background: var(--surface-strong, #0a1931); color: var(--text); box-shadow: 0 24px 70px rgba(0,0,0,.45); }
.manual-header { flex: 0 0 auto; display: flex; justify-content: space-between; gap: 20px; padding: 23px 26px 19px; border-bottom: 1px solid var(--border); }
.manual-eyebrow { color: var(--cyan); font-size: 10px; font-weight: 800; letter-spacing: 1px; }
.manual-title-wrap h2 { margin: 5px 0 4px; font-size: 24px; font-weight: 800; }
.manual-title-wrap p { color: var(--muted); font-size: 13px; }
.manual-close { width: 36px; height: 36px; flex: 0 0 36px; border: 1px solid var(--border); border-radius: 9px; background: transparent; color: var(--muted); font-size: 24px; cursor: pointer; }
.manual-body { overflow-y: auto; padding: 18px 26px 22px; }
.manual-intro { padding: 15px 17px; margin-bottom: 15px; border-left: 3px solid var(--cyan); border-radius: 8px; background: rgba(89,206,216,.08); }
.manual-intro strong { font-size: 13px; }
.manual-intro p { margin-top: 5px; color: var(--muted); font-size: 12px; line-height: 1.6; }
.manual-body details { margin: 9px 0; border: 1px solid var(--border); border-radius: 9px; background: rgba(255,255,255,.015); }
.manual-body summary { padding: 13px 15px; font-size: 13px; font-weight: 700; cursor: pointer; list-style-position: inside; }
.manual-section-content { padding: 0 17px 15px; color: var(--muted); font-size: 12px; line-height: 1.65; }
.manual-section-content p { margin: 8px 0; }
.manual-section-content ul, .manual-section-content ol { padding-left: 21px; margin: 8px 0; }
.manual-section-content li { margin: 4px 0; }
.manual-section-content b { color: var(--text); }
.manual-note { padding: 10px 12px; border-radius: 7px; background: rgba(59,130,246,.09); }
.manual-table-wrap { overflow-x: auto; margin: 10px 0; }
.manual-access-table { width: 100%; min-width: 600px; border-collapse: collapse; font-size: 11px; }
.manual-access-table th, .manual-access-table td { padding: 8px 9px; border: 1px solid var(--border); text-align: left; }
.manual-access-table thead { background: rgba(89,206,216,.1); }
.manual-access-table tbody th { font-weight: 600; }
.manual-faq { margin-top: 10px; padding: 10px 12px; border-radius: 8px; background: rgba(148,163,184,.08); }
.manual-footer { flex: 0 0 auto; display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 13px 26px; border-top: 1px solid var(--border); color: var(--muted); font-size: 11px; }
.manual-footer a { color: var(--cyan); font-weight: 700; text-decoration: none; white-space: nowrap; }
.manual-footer a:hover { text-decoration: underline; }

:global(:root[data-theme="light"]) .manual-dialog { background: #fff; }
:global(:root[data-theme="light"]) .manual-body details { background: #fff; }
:global(:root[data-theme="light"]) .manual-intro { background: #eff8fa; }

@media (max-width: 640px) {
  .manual-backdrop { padding: 8px; }
  .manual-dialog { max-height: 94vh; border-radius: 12px; }
  .manual-header { padding: 17px; }
  .manual-body { padding: 12px 14px 16px; }
  .manual-title-wrap h2 { font-size: 20px; }
  .manual-footer { align-items: flex-start; flex-direction: column; padding: 12px 16px; }
}
</style>
