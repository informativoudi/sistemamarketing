/* ============================================================
   Ícones de apoio (traço de 2 px, cantos arredondados, 24 × 24)
   Mesmo estilo de linha do Design System (Lucide). Servem para dar
   leitura aos títulos, avisos e listas sem mudar nenhuma palavra.
   - escolher(texto): acha o ícone pelo assunto do título (pt-BR).
   - svg(nome, cor): marcação SVG; dataUrl(nome, cor): para <img>.
   - png(nome, cor, px): PNG (ArrayBuffer) para Word e PowerPoint.
   ============================================================ */
(function (raiz) {
  'use strict';

  var P = {
    documento: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
    pessoas: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    relogio: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    calendario: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/><path d="m9 16 2 2 4-4"/>',
    troca: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    escola: '<path d="M21.42 10.92a1 1 0 0 0-.02-1.84l-8.57-3.9a2 2 0 0 0-1.66 0l-8.57 3.9a1 1 0 0 0 0 1.83l8.57 3.91a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
    sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    coracao: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>',
    telefone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    email: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    balanca: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
    cadeado: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    escudo: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    alvo: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    dinheiro: '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
    grafico: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    alerta: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    lampada: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
    lista: '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>',
    predio: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
    mapa: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    megafone: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    livro: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    maleta: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
    check: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    engrenagem: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    aperto: '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
    estrela: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
    imagem: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    seta: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    folha: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
    casa: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'
  };

  /* Assunto → ícone. Busca sem acento e em minúsculas; a primeira regra que bate vence. */
  var REGRAS = [
    [/importan|^atencao$|atencao:|aviso|alerta|proibid|penalid|advertenc/, 'alerta'],
    [/comunica|divulgac|campanha|anuncio|informativ|acompanhe|novidade/, 'megafone'],
    [/falta|ausenc|atestado|abono|calendar|prazo|data|agenda|vencimento/, 'calendario'],
    [/horari|jornada|\bhora|ponto|atraso|pontualid|turno|expedient/, 'relogio'],
    [/troca|altera|muda|substitu|transfer/, 'troca'],
    [/escola|estud|aprendiz|curso|formac|capacit|treinament|educa/, 'escola'],
    [/ferias|recesso|folga|descanso/, 'sol'],
    [/saude|medic|bem-estar|bem estar|mental|cuidado|doenc|tratament|consulta|exame|atencao primaria|\baps\b/, 'coracao'],
    [/telefone|ligac|whatsapp|central/, 'telefone'],
    [/e-mail|email|correio/, 'email'],
    [/duvida|pergunta|faq|contato|canal|atendimento|fale|converse|conversa|contador/, 'chat'],
    [/regra|norma|politica|conduta|lei\b|juridic|direito|dever|codigo|compliance|etica/, 'balanca'],
    [/sigilo|confidencial|lgpd|privacidade|senha|acesso/, 'cadeado'],
    [/seguranc|protec|prevenc|risco/, 'escudo'],
    [/objetivo|meta|finalidade|proposito|missao|visao/, 'alvo'],
    [/beneficio|vantage|salari|pagament|remunerac|financ|valor|custo|reembolso|tribut|imposto|fiscal|nota/, 'dinheiro'],
    [/resultado|indicador|numero|metric|desempenho|avaliac/, 'grafico'],
    [/dica|boas pratica|sugest|orientac|recomend/, 'lampada'],
    [/processo|etapa|fluxo|procediment|passo|como fazer|checklist/, 'lista'],
    [/documento|formulario|cadastro|registro|declarac|contrato|termo de/, 'documento'],
    [/lideranc|gestor|equipe|\btime\b|colaborador|pessoas|\brh\b|recursos humanos|empregad|funcionar/, 'pessoas'],
    [/local|endereco|onde|unidade|sede|mapa/, 'mapa'],
    [/cooperativ|empresa|unimed|institucional|quem somos|sobre/, 'predio'],
    [/definic|conceito|glossario|termos|introduc|apresentac/, 'livro'],
    [/responsab|papel|papeis|atribuic|funcao|cargo|trabalho/, 'maleta'],
    [/parceri|relacionament|acordo|negociac/, 'aperto'],
    [/sustentab|ambient|natureza/, 'folha'],
    [/sistema|ferramenta|configurac|tecnolog|aplicativo|app\b/, 'engrenagem'],
    [/reconhec|destaque|premi|excelenc/, 'estrela'],
    [/conclus|consideraç|considerac|final|encerra/, 'check']
  ];
  function semAcento(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function escolher(texto, padrao) {
    var t = semAcento(texto);
    for (var i = 0; i < REGRAS.length; i++) if (REGRAS[i][0].test(t)) return REGRAS[i][1];
    return padrao === undefined ? 'documento' : padrao;
  }

  function svg(nome, cor, larg) {
    var p = P[nome] || P.documento;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + (larg || 24) + '" height="' + (larg || 24) + '" viewBox="0 0 24 24" fill="none" stroke="' + (cor || '#004e4c') + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  }
  function dataUrl(nome, cor) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(nome, cor, 96)); }

  /* PNG para Word/PowerPoint (o Office antigo não lê SVG). */
  function png(nome, cor, px) {
    px = px || 192;
    return new Promise(function (ok, falha) {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas'); c.width = c.height = px;
        c.getContext('2d').drawImage(img, 0, 0, px, px);
        c.toBlob(function (b) { if (!b) return falha(new Error('ícone')); b.arrayBuffer().then(ok, falha); }, 'image/png');
      };
      img.onerror = function () { falha(new Error('ícone')); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(nome, cor, px));
    });
  }

  raiz.UnimedIcones = { escolher: escolher, svg: svg, dataUrl: dataUrl, png: png, nomes: Object.keys(P), semAcento: semAcento };
})(window);
