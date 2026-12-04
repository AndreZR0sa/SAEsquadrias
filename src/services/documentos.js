function escaparHtml(valor) {
  return String(valor ?? '—').replace(/[&<>"']/g, (caractere) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[caractere]);
}

function nomeArquivo(titulo) {
  return String(titulo || 'documento')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'documento';
}

/**
 * Abre uma visualização imprimível dos dados já carregados na tela.
 * Na janela aberta, o usuário pode imprimir/salvar em PDF ou baixar o HTML.
 */
export function abrirDocumento(
  { titulo, subtitulo = '', indicadores = [], secoes = [] },
  janelaExistente = null
) {
  const janela = janelaExistente || window.open('', '_blank');

  if (!janela) {
    window.alert('O navegador bloqueou a nova janela. Permita pop-ups para este endereço e tente novamente.');
    return false;
  }

  const totalRegistros = secoes.reduce(
    (total, secao) => total + (Array.isArray(secao.linhas) ? secao.linhas.length : 0),
    0
  );
  const geradoEm = new Date().toLocaleString('pt-BR');
  const tituloSeguro = escaparHtml(titulo || 'Documento');
  const secoesHtml = secoes.map((secao) => {
    const colunas = Array.isArray(secao.colunas) ? secao.colunas : [];
    const linhas = Array.isArray(secao.linhas) ? secao.linhas : [];
    const cabecalho = colunas.map((coluna) => `<th>${escaparHtml(coluna)}</th>`).join('');
    const corpo = linhas.map((linha) => {
      const celulas = (Array.isArray(linha) ? linha : [linha])
        .map((celula) => `<td>${escaparHtml(celula)}</td>`)
        .join('');
      return `<tr>${celulas}</tr>`;
    }).join('');
    const imagensHtml = Array.isArray(secao.imagens) && secao.imagens.length
      ? `<div class="evidence-grid">${secao.imagens.map((imagem) => `
          <figure><img src="${escaparHtml(imagem.src)}" alt="${escaparHtml(imagem.alt || 'Evidência fotográfica')}"><figcaption>${escaparHtml(imagem.legenda || 'Evidência fotográfica')}</figcaption></figure>
        `).join('')}</div>`
      : '';

    return `
      <section class="document-section">
        <div class="section-heading">
          <h2>${escaparHtml(secao.titulo || 'Registros')}</h2>
          <span>${linhas.length} registro(s)</span>
        </div>
        ${secao.descricao ? `<p class="section-description">${escaparHtml(secao.descricao)}</p>` : ''}
        ${linhas.length
          ? `<div class="table-wrap"><table><thead><tr>${cabecalho}</tr></thead><tbody>${corpo}</tbody></table></div>`
          : `<p class="empty">${escaparHtml(secao.vazio || 'Nenhum registro encontrado para esta seção.')}</p>`}
        ${imagensHtml}
      </section>`;
  }).join('');

  const indicadoresHtml = indicadores.length
    ? `<section class="metrics">${indicadores.map((item) => `
        <article class="metric"><span>${escaparHtml(item.rotulo)}</span><strong>${escaparHtml(item.valor)}</strong></article>
      `).join('')}</section>`
    : '';

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${tituloSeguro} | HOVICEsquadrias</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 28px; color: #14243b; background: #eef2f7; font-family: Arial, Helvetica, sans-serif; }
    .toolbar { max-width: 1180px; margin: 0 auto 16px; display: flex; gap: 10px; justify-content: flex-end; flex-wrap: wrap; }
    .toolbar button { border: 0; border-radius: 7px; padding: 11px 15px; background: #0b2447; color: #fff; font-weight: 700; cursor: pointer; }
    .toolbar button.secondary { background: #dce6f2; color: #14243b; }
    .sheet { max-width: 1180px; margin: 0 auto; padding: 34px; background: #fff; box-shadow: 0 8px 30px rgba(15, 35, 60, .09); }
    .brand { display: flex; justify-content: space-between; align-items: center; gap: 20px; padding-bottom: 18px; border-bottom: 3px solid #0b2447; }
    .brand-mark { font-size: 13px; font-weight: 800; letter-spacing: 1.4px; color: #0b2447; }
    .brand-mark span { display: block; margin-top: 4px; font-size: 10px; font-weight: 500; letter-spacing: 2px; color: #64748b; }
    .document-type { color: #64748b; font-size: 10px; font-weight: 700; letter-spacing: 1.2px; text-align: right; text-transform: uppercase; }
    h1 { margin: 24px 0 7px; color: #0b2447; font-size: 25px; }
    .subtitle { margin: 0; color: #52647b; font-size: 12px; line-height: 1.6; }
    .metadata { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-top: 14px; color: #64748b; font-size: 10px; }
    .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; margin: 22px 0; }
    .metric { min-width: 0; padding: 12px; border: 1px solid #d8e1ec; border-radius: 7px; background: #f8fafc; }
    .metric span { display: block; color: #64748b; font-size: 9px; font-weight: 700; letter-spacing: .5px; text-transform: uppercase; }
    .metric strong { display: block; margin-top: 6px; color: #0b2447; font-size: 20px; overflow-wrap: anywhere; }
    .document-section { margin-top: 24px; page-break-inside: auto; }
    .section-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; border-bottom: 1px solid #d8e1ec; padding-bottom: 8px; }
    .section-heading h2 { margin: 0; color: #0b2447; font-size: 15px; }
    .section-heading span { color: #64748b; font-size: 10px; white-space: nowrap; }
    .section-description { color: #64748b; font-size: 10px; line-height: 1.5; }
    .table-wrap { width: 100%; overflow: visible; }
    table { width: 100%; margin-top: 10px; border-collapse: collapse; table-layout: auto; }
    th, td { padding: 8px 7px; border: 1px solid #d8e1ec; text-align: left; vertical-align: top; font-size: 9px; line-height: 1.45; overflow-wrap: anywhere; white-space: pre-wrap; }
    th { background: #edf3f9; color: #233d5b; font-size: 8px; letter-spacing: .3px; text-transform: uppercase; }
    tr { page-break-inside: avoid; }
    .empty { padding: 14px; color: #64748b; background: #f8fafc; border: 1px dashed #cbd5e1; font-size: 11px; }
    .evidence-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 14px; }
    .evidence-grid figure { margin: 0; padding: 8px; border: 1px solid #d8e1ec; border-radius: 6px; break-inside: avoid; }
    .evidence-grid img { display: block; width: 100%; max-height: 230px; object-fit: contain; }
    .evidence-grid figcaption { padding-top: 6px; color: #64748b; font-size: 9px; }
    .footer { margin-top: 30px; padding-top: 10px; border-top: 1px solid #d8e1ec; color: #94a3b8; font-size: 9px; text-align: center; }
    @page { size: A4 landscape; margin: 12mm; }
    @media (max-width: 700px) { body { padding: 10px; } .sheet { padding: 18px; } .brand { align-items: flex-start; flex-direction: column; } .document-type { text-align: left; } .evidence-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media print { body { padding: 0; background: #fff; } .toolbar { display: none !important; } .sheet { max-width: none; padding: 0; box-shadow: none; } .document-section { break-inside: auto; } .section-heading, .metrics { break-inside: avoid; } th { print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
  </style>
</head>
<body>
  <nav class="toolbar" aria-label="Ações do documento">
    <button type="button" onclick="window.print()">Imprimir / Salvar como PDF</button>
    <button class="secondary" type="button" onclick="baixarHtml()">Baixar documento HTML</button>
    <button class="secondary" type="button" onclick="window.close()">Fechar</button>
  </nav>
  <main class="sheet">
    <header class="brand">
      <div class="brand-mark">S.A. ESQUADRIAS<span>HOVICE SQUADRIAS</span></div>
      <div class="document-type">Documento do sistema · uso interno</div>
    </header>
    <h1>${tituloSeguro}</h1>
    ${subtitulo ? `<p class="subtitle">${escaparHtml(subtitulo)}</p>` : ''}
    <div class="metadata"><span>Gerado em: ${escaparHtml(geradoEm)}</span><span>${totalRegistros} registro(s) incluído(s)</span></div>
    ${indicadoresHtml}
    ${secoesHtml}
    <footer class="footer">HOVICEsquadrias · Documento gerado a partir dos dados disponíveis no sistema no momento da exportação.</footer>
  </main>
  <script>
    function baixarHtml() {
      const conteudo = '<!doctype html>\\n' + document.documentElement.outerHTML;
      const arquivo = new Blob([conteudo], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(arquivo);
      const link = document.createElement('a');
      link.href = url;
      link.download = '${nomeArquivo(titulo)}.html';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  </script>
</body>
</html>`;

  janela.document.open();
  janela.document.write(html);
  janela.document.close();
  janela.focus();
  return true;
}
