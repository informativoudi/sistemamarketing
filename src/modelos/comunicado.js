/* ============================================================
   Modelo · Comunicado impresso (A4, A5 ou A3) — uma página
   Mesma linha do comunicado da Reforma Tributária: topo verde petróleo
   com a marca, chapéu e título em Slab; cartões em forma de box para
   cada bloco do texto; datas viram etiquetas; tópicos ganham ícones;
   rodapé verde com a chamada final.
   O texto nunca muda: o modelo só decide o arranjo e, se precisar,
   reduz o corpo da letra (até 72%) para tudo caber na folha.
   Conteúdo: blocos separados por linha em branco. Linha curta sozinha
   (ou começando com "## ") é título de bloco; linhas com "- " são tópicos.
   ============================================================ */
(function (raiz) {
  'use strict';
  var M = raiz.UnimedMotor;
  function Ic() { return raiz.UnimedIcones; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function url(base, caminho) {
    if (!caminho) return '';
    if (/^(https?:|data:)/.test(caminho)) return caminho;
    return (base || '').replace(/\/?$/, '/') + caminho.replace(/^\//, '');
  }
  function limpar(v) { return String(v == null ? '' : v).replace(/[ \t]+/g, ' ').trim(); }

  var TAM = { A4: { w: 794, h: 1123, mm: [210, 297] }, A5: { w: 559, h: 794, mm: [148, 210] }, A3: { w: 1123, h: 1587, mm: [297, 420] } };
  var MESES = 'janeiro|fevereiro|mar[cç]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro';
  var DATA = new RegExp('((?:a partir de|até|ate|desde|no dia|em|dia)\\s+)?(\\d{1,2}º?\\s+de\\s+(?:' + MESES + ')(?:\\s+de\\s+\\d{4})?)', 'i');

  /* Blocos: título (opcional) + parágrafos e tópicos. */
  function blocos(texto) {
    var partes = String(texto || '').replace(/\r\n?/g, '\n').split(/\n[ \t]*\n/).map(function (p) { return p.trim(); }).filter(Boolean);
    var lista = [], atual = null;
    function novo(t) { atual = { titulo: t, itens: [] }; lista.push(atual); }
    partes.forEach(function (p, i) {
      var linhas = p.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
      var primeira = linhas[0], puro = M.semMarcas(primeira).replace(/^#+\s*/, '').trim();
      var ehTitulo = /^##?\s+/.test(primeira) || (linhas.length >= 1 && puro.length <= 70 && !/[.!?;,:…]$/.test(puro) && !/^[-•*]\s/.test(puro) && !/^>>/.test(primeira) && i < partes.length - 1);
      if (ehTitulo) { novo(puro); linhas.shift(); }
      if (!atual) novo('');
      if (linhas.length) atual.itens = atual.itens.concat(M.dividirTexto(linhas.join('\n'), 0, false));
    });
    return lista.filter(function (b) { return b.titulo || b.itens.length; });
  }

  function decidir(formato, marca, tendencias, dados) {
    var t = String(dados.tamanho || 'A4').toUpperCase().match(/A[345]/); t = t ? t[0] : 'A4';
    var bl = blocos(dados.texto);
    bl.forEach(function (b, i) {
      var txt = b.itens.map(function (x) { return x.texto || (x.itens || []).join(' '); }).join(' ');
      b.chars = M.semMarcas(txt).length;
      b.temLista = b.itens.some(function (x) { return x.tipo === 'lista'; });
      var d = DATA.exec(M.semMarcas(txt));
      b.data = d ? (d[1] ? d[1].replace(/^ate\b/i, 'até') : '') + d[2] : null;
      if (b.data) b.data = b.data.charAt(0).toUpperCase() + b.data.slice(1);
      b.icone = Ic().escolher(b.titulo + ' ' + txt.slice(0, 80), 'documento');
    });
    // Arranjo: o 1º bloco em destaque na largura toda; blocos curtos vizinhos lado a lado; o último, se for curto e houver 4+, fica sem cartão.
    var linhas = [], i = 0;
    while (i < bl.length) {
      var b = bl[i];
      if (i === 0) { b.estilo = 'destaque'; linhas.push([b]); i++; continue; }
      if (bl.length >= 4 && i === bl.length - 1 && !b.temLista && b.chars < 360) { b.estilo = 'livre'; linhas.push([b]); i++; continue; }
      var prox = bl[i + 1];
      var ultimoLivre = bl.length >= 4 && i + 1 === bl.length - 1 && prox && !prox.temLista && prox.chars < 360;
      if (prox && !ultimoLivre && b.chars < 460 && prox.chars < 460) {
        b.estilo = b.temLista ? 'tinta' : 'contorno'; prox.estilo = prox.temLista ? 'tinta' : 'contorno';
        linhas.push([b, prox]); i += 2; continue;
      }
      b.estilo = b.temLista ? 'tinta' : 'contorno'; linhas.push([b]); i++;
    }
    var marcaNome = /Grupo/i.test(dados.marca || '') ? 'interno' : 'externo';
    return {
      variante: 'comunicado', tamanho: t, pagina: TAM[t], linhas: linhas, logo: marcaNome,
      caracteres: M.contar(dados.texto),
      chips: ['Comunicado', t + ' (' + TAM[t].mm[0] + ' × ' + TAM[t].mm[1] + ' mm)', bl.length + (bl.length === 1 ? ' bloco' : ' blocos')],
      porque: [
        'Comunicado de uma página em ' + t + ', com o texto exatamente como veio.',
        bl.length + ' bloco(s) de conteúdo: o primeiro em destaque; blocos curtos vizinhos ficam lado a lado.',
        bl.some(function (x) { return x.data; }) ? 'Datas encontradas no texto viraram etiquetas no topo do bloco.' : 'Nenhuma data no texto (datas como "1º de janeiro de 2027" viram etiqueta).',
        bl.some(function (x) { return x.temLista; }) ? 'Blocos com tópicos ganham fundo quente e um ícone por tópico.' : null,
        'Se o texto for longo, a letra diminui um pouco (até 72%) para caber na folha; acima disso, divida em dois comunicados.'
      ].filter(Boolean)
    };
  }

  function render(plano, dados, marca, opcoes) {
    opcoes = opcoes || {};
    var base = opcoes.baseUrl || '';
    var c = marca.cores, F = marca.tipografia.familia, FS = marca.tipografia.familiaSlab || "'Unimed Slab', Georgia, serif";
    var T = plano.pagina, k = T.w / 794;
    var kf = plano.tamanho === 'A5' ? 0.82 : k; // no A5 a letra encolhe menos que a folha, para continuar legível impressa
    function P(n) { return 'calc(var(--s) * ' + (Math.round(n * kf * 100) / 100) + 'px)'; }
    function Q(n) { return (Math.round(n * k * 100) / 100) + 'px'; } // medidas que não encolhem
    var PET = '#00433f', CIT = '#d3d92b', V50 = '#e6f6ef', V100 = '#c4ebd9', V200 = '#8fd9b8', QUENTE = '#fdf1e7', LAR_E = '#b55816';
    function rico(t) {
      return esc(t).replace(/\*\*([\s\S]+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*\w])\*(?=\S)([^*\n]+?)\*(?!\*)/g, '$1<em>$2</em>')
        .replace(/==\([a-z0-9-]+\)([\s\S]+?)==/g, '<mark>$1</mark>').replace(/==([\s\S]+?)==/g, '<mark>$1</mark>');
    }
    function itensHtml(b) {
      return b.itens.map(function (x) {
        if (x.tipo === 'lista') {
          return '<div class="topicos">' + x.itens.map(function (it) {
            return '<div class="topico"><img data-x="img" alt="" src="' + Ic().dataUrl(Ic().escolher(it, 'check'), b.estilo === 'tinta' ? LAR_E : c.institucional) + '"><p data-x="texto">' + rico(it) + '</p></div>';
          }).join('') + '</div>';
        }
        return '<p class="par" data-x="texto">' + rico(x.texto) + '</p>';
      }).join('');
    }
    function bloco(b) {
      var cabeca = '';
      if (b.titulo || b.data) {
        cabeca = '<div class="bl-cab">' + (b.titulo ? '<h2 data-x="texto">' + esc(b.titulo) + '</h2>' : '<span></span>') +
          (b.data && b.estilo !== 'livre' ? '<span class="chip ' + (b.estilo === 'destaque' ? 'chip-cit' : '') + '" data-x="caixa"><span data-x="texto">' + esc(b.data) + '</span></span>' : '') + '</div>';
      }
      return '<section class="bloco ' + b.estilo + '"' + (b.estilo === 'livre' ? '' : ' data-x="caixa"') + '>' + cabeca + itensHtml(b) + '</section>';
    }
    var corpo = plano.linhas.map(function (l) {
      return l.length === 2 ? '<div class="par2">' + bloco(l[0]) + bloco(l[1]) + '</div>' : bloco(l[0]);
    }).join('');
    var logo = plano.logo === 'interno' ? 'assets/logos/grupo-branco.png' : 'assets/logos/unimed-box.png';
    var fontes = ((marca.tipografia && marca.tipografia.arquivos) || []).map(function (x) {
      return '@font-face{font-family:"' + x.familia + '";src:url(' + url(base, x.arquivo) + ') format("woff2");font-weight:' + x.peso + ';font-style:' + (x.estilo || 'normal') + ';}';
    }).join('');
    var R = function (n) { return Q(n) + ' ' + Q(n) + ' 0 ' + Q(n); };
    var css = fontes + 'html,body{margin:0;padding:0;background:#e8e4de;}*{box-sizing:border-box;}' +
      '.folha{--s:1;position:relative;width:' + T.w + 'px;height:' + T.h + 'px;margin:0 auto;background:#fff;overflow:hidden;display:flex;flex-direction:column;font-family:' + F + ';color:#3c3c3b;}' +
      '.topo{position:relative;background:' + PET + ';padding:' + P(44) + ' ' + Q(64) + ' ' + P(30) + ';overflow:hidden;flex:none;}' +
      '.marca-agua{position:absolute;right:' + Q(-60) + ';top:' + Q(-20) + ';width:' + Q(330) + ';height:auto;opacity:.08;}' +
      '.topo-l{position:relative;display:flex;justify-content:space-between;align-items:center;}.logo{height:' + Q(50) + ';width:auto;display:block;}' +
      '.cab{font-size:' + Q(12) + ';font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.78);margin:0;}' +
      '.chapeu{position:relative;margin:' + P(34) + ' 0 ' + P(10) + ';font-size:' + P(13) + ';font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:' + CIT + ';}' +
      '.topo h1{position:relative;margin:0;max-width:' + Q(620) + ';font-family:' + FS + ';font-weight:700;font-size:' + P(42) + ';line-height:1.05;color:#fff;}' +
      '.miolo{flex:1;display:flex;flex-direction:column;gap:' + P(16) + ';padding:' + P(24) + ' ' + Q(64) + ' 0;min-height:0;}' +
      '.intro{margin:0;font-size:' + P(14.5) + ';line-height:1.5;}' +
      '.bloco{border-radius:' + R(16) + ';padding:' + P(18) + ' ' + P(22) + ';display:flex;flex-direction:column;gap:' + P(10) + ';}' +
      '.destaque{background:' + V50 + ';}.tinta{background:' + QUENTE + ';}.contorno{border:1px solid ' + V200 + ';}.livre{padding:0 ' + Q(2) + ';border-radius:0;}' +
      '.bl-cab{display:flex;justify-content:space-between;align-items:center;gap:' + P(14) + ';flex-wrap:wrap;}' +
      '.bloco h2{margin:0;font-size:' + P(17) + ';line-height:1.2;font-weight:700;color:' + PET + ';}.destaque h2{font-size:' + P(19) + ';}' +
      '.chip{display:inline-flex;align-items:center;font-size:' + P(12) + ';font-weight:700;color:' + PET + ';background:' + V100 + ';border-radius:999px;padding:' + P(4) + ' ' + P(12) + ';white-space:nowrap;}.chip-cit{background:' + CIT + ';}' +
      '.par{margin:0;font-size:' + P(13.5) + ';line-height:1.5;}.destaque .par{font-size:' + P(14) + ';}' +
      '.topicos{display:flex;flex-direction:column;gap:' + P(10) + ';}.topico{display:flex;gap:' + P(10) + ';align-items:flex-start;}' +
      '.topico img{flex:none;width:' + P(20) + ';height:' + P(20) + ';margin-top:' + P(1) + ';}.topico p{margin:0;font-size:' + P(13.5) + ';line-height:1.45;}' +
      '.par2{display:grid;grid-template-columns:1.12fr 1fr;gap:' + P(16) + ';}' +
      'strong{font-weight:700;color:' + PET + ';}mark{background:' + CIT + ';color:' + PET + ';border-radius:999px;padding:0 ' + P(5) + ';}' +
      '.rodape{position:relative;flex:none;background:' + c.institucional + ';padding:' + P(20) + ' ' + Q(64) + ';display:flex;align-items:center;justify-content:space-between;gap:' + Q(24) + ';overflow:hidden;margin-top:' + P(18) + ';}' +
      '.rodape p{margin:0;max-width:' + Q(520) + ';font-family:' + FS + ';font-weight:700;font-size:' + P(19) + ';line-height:1.2;color:#fff;}.rodape img{width:' + Q(64) + ';height:auto;opacity:.9;}';
    // Cabe na folha: reduz --s em passos de 3% até o conteúdo caber (mín. 72%).
    var script = '(function(){if(window.frameElement&&/html2canvas/.test(window.frameElement.className||""))return;' +
      'var f=document.querySelector(".folha"),m=document.querySelector(".miolo");' +
      'function caber(){var s=1;f.style.setProperty("--s",s);while(m.scrollHeight>m.clientHeight+1&&s>0.72){s=Math.round((s-0.03)*100)/100;f.style.setProperty("--s",s);}' +
      'try{parent.postMessage({tipo:"unimed-paginado"},"*");}catch(e){}}' +
      'caber();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(caber);})();';
    var intro = limpar(dados.introducao);
    return '<!doctype html>\n<!-- Comunicado ' + esc(opcoes.codigo || '') + ' · ' + plano.tamanho + ' -->\n<html lang="pt-BR"><head><meta charset="utf-8"><title>' + esc(M.semMarcas(dados.titulo || 'Comunicado')) + '</title><style>' + css + '</style></head><body>' +
      '<div class="folha" data-x="peca">' +
      '<header class="topo" data-x="caixa"><img class="marca-agua" alt="" src="' + esc(url(base, 'assets/logos/pinheiro-branco.png')) + '">' +
      '<div class="topo-l"><img class="logo" data-x="img" alt="' + (plano.logo === 'interno' ? 'Grupo Unimed Uberlândia' : 'Unimed Uberlândia') + '" src="' + esc(url(base, logo)) + '">' +
      (limpar(dados.cabecalho) ? '<p class="cab" data-x="texto">' + esc(limpar(dados.cabecalho)) + '</p>' : '') + '</div>' +
      (limpar(dados.chapeu) ? '<p class="chapeu" data-x="texto">' + esc(limpar(dados.chapeu)) + '</p>' : '<div style="height:' + P(34) + '"></div>') +
      '<h1 data-x="texto">' + esc(M.semMarcas(limpar(dados.titulo))) + '</h1></header>' +
      '<main class="miolo">' + (intro ? '<p class="intro" data-x="texto">' + rico(intro) + '</p>' : '') + corpo + '</main>' +
      (limpar(dados.chamada) ? '<footer class="rodape" data-x="caixa"><p data-x="texto">' + rico(limpar(dados.chamada)) + '</p><img data-x="img" alt="" src="' + esc(url(base, 'assets/logos/pinheiro-branco.png')) + '"></footer>' : '') +
      '</div><script>' + script + '<\/script></body></html>';
  }

  raiz.UnimedModelos = raiz.UnimedModelos || {};
  raiz.UnimedModelos.comunicado = { decidir: decidir, render: render };
})(window);
