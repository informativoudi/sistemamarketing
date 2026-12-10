/* ============================================================
   Exportar a peça em Imagem (PNG), PDF e PowerPoint (PPTX)
   - Imagem e PDF: fotografia fiel do e-mail (PDF mantém o link do botão).
   - PowerPoint: um slide do tamanho do e-mail, com caixas, imagens e
     TEXTOS EDITÁVEIS nas mesmas posições, para ajustes de texto.
   As bibliotecas ficam em src/vendor e só carregam quando alguém exporta.
   ============================================================ */
(function (raiz) {
  'use strict';

  var LIBS = {
    html2canvas: 'src/vendor/html2canvas.min.js',
    jspdf: 'src/vendor/jspdf.umd.min.js',
    pptx: 'src/vendor/pptxgen.bundle.js'
  };
  var carregadas = {};

  function carregar(nome) {
    if (carregadas[nome]) return carregadas[nome];
    carregadas[nome] = new Promise(function (ok, falha) {
      var s = document.createElement('script');
      s.src = LIBS[nome];
      s.onload = ok;
      s.onerror = function () { delete carregadas[nome]; falha(new Error('Não consegui carregar a ferramenta de exportação.')); };
      document.head.appendChild(s);
    });
    return carregadas[nome];
  }

  /* Monta o e-mail num quadro invisível, do tamanho real, e espera as imagens. */
  function montar(html, largura) {
    largura = largura || 680;
    return new Promise(function (ok, falha) {
      var quadro = document.createElement('iframe');
      quadro.setAttribute('aria-hidden', 'true');
      quadro.tabIndex = -1;
      quadro.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + largura + 'px;height:2000px;border:0;visibility:hidden;';
      document.body.appendChild(quadro);
      var limite = setTimeout(function () { falha(new Error('O e-mail demorou demais para montar.')); }, 20000);
      quadro.onload = function () {
        var doc = quadro.contentDocument;
        var imgs = Array.prototype.slice.call(doc.images);
        Promise.all(imgs.map(function (img) {
          if (img.complete) return Promise.resolve();
          return new Promise(function (r) { img.onload = img.onerror = r; });
        })).then(function () {
          return doc.fonts && doc.fonts.ready ? doc.fonts.ready : null;
        }).then(function () {
          quadro.style.height = Math.ceil(doc.documentElement.scrollHeight) + 'px';
          setTimeout(function () {
            clearTimeout(limite);
            var cartao = doc.querySelector('[data-x="email"],[data-x="peca"]');
            if (!cartao) return falha(new Error('Modelo sem área de e-mail marcada.'));
            ok({ quadro: quadro, doc: doc, cartao: cartao, largura: largura, sair: function () { quadro.remove(); } });
          }, 60);
        });
      };
      quadro.srcdoc = html;
    });
  }

  function baixarBlob(blob, nome) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nome;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  var PESOS = ['200', '300', '400', 'italic 400', '600', '700', 'italic 700', '800', '900'];
  function carregarPesos(doc) {
    var f = doc && doc.fonts;
    if (!f || !f.load) return Promise.resolve();
    var lista = PESOS.map(function (w) { return w + ' 16px "Unimed Sans"'; }).concat(['400 16px "Unimed Slab"', '700 16px "Unimed Slab"']);
    return Promise.all(lista.map(function (x) { return f.load(x).catch(function () {}); })).then(function () { return f.ready; });
  }
  async function fotografar(m, escala, alvo) {
    await carregar('html2canvas');
    // O desenho usa as fontes carregadas na página e na peça: carrega todos os pesos nas duas.
    await Promise.all([carregarPesos(document), carregarPesos(m.doc)]);
    return raiz.html2canvas(alvo || m.cartao, {
      scale: escala || 2, useCORS: true, backgroundColor: '#ffffff', logging: false, windowWidth: m.largura,
      // Garante todos os pesos da Unimed Sans carregados na cópia antes de desenhar.
      onclone: function (doc) { return carregarPesos(doc); }
    });
  }

  /* ---------- Imagem (PNG ou JPG) ----------
     info.escala: 2 no e-mail (nítido em tela retina); 1 nas peças de tamanho fixo (pixels exatos). */
  async function imagem(html, nome, info, tipo) {
    info = info || {};
    var m = await montar(html, info.largura);
    try {
      var tela = await fotografar(m, info.escala || 2);
      var mime = tipo === 'jpg' ? 'image/jpeg' : 'image/png';
      var blob = await new Promise(function (ok) { tela.toBlob(ok, mime, 1.0); }); // JPG com qualidade máxima; PNG é sem perda
      if (info.blob) return blob;
      baixarBlob(blob, nome + '.' + tipo);
    } finally { m.sair(); }
  }
  function png(html, nome, info) { return imagem(html, nome, info, 'png'); }
  function jpg(html, nome, info) { return imagem(html, nome, info, 'jpg'); }

  /* ---------- PDF ----------
     Uma página do tamanho da peça; com [data-x="pagina"] (cartilha), uma página por folha A4.
     info.dpi: resolução de impressão (ex.: Painel SMU 150 dpi → tamanho físico certo). */
  /* html pode ser uma lista (ex.: frente e verso): cada peça vira página(s) do mesmo PDF. */
  async function pdf(html, nome, info) {
    info = info || {};
    var lista = Array.isArray(html) ? html : [html];
    await carregar('jspdf');
    var J = raiz.jspdf.jsPDF;
    var doc = null;
    for (var q = 0; q < lista.length; q++) doc = await paginasPdf(lista[q], info, J, doc);
    doc.setProperties({ title: nome, creator: 'Gerador de Peças · Unimed Uberlândia' });
    doc.save(nome + '.pdf');
  }
  async function paginasPdf(html, info, J, doc) {
    var m = await montar(html, info.largura);
    try {
      var paginas = Array.prototype.slice.call(m.doc.querySelectorAll('[data-x="pagina"]')).filter(function (p) { return p.getBoundingClientRect().height > 0; });
      var alvos = paginas.length ? paginas : [m.cartao];
      for (var i = 0; i < alvos.length; i++) {
        var alvo = alvos[i];
        var base = alvo.getBoundingClientRect();
        var w = base.width, h = base.height;
        var tela = await fotografar(m, info.escalaPdf || (info.dpi ? Math.max(2, Math.min(4, info.dpi / 96)) : 2), alvo);
        var unid = info.dpi ? 'in' : 'px', fw = info.dpi ? w / info.dpi : w, fh = info.dpi ? h / info.dpi : h;
        // Impressos: sangria (ex.: 3 mm) + área das marcas de corte (5 mm) em volta do formato final.
        var sg = info.dpi && info.sangria ? info.sangria / 25.4 : 0, mc = sg ? 5 / 25.4 : 0, ox = sg + mc;
        var pw = fw + 2 * ox, ph = fh + 2 * ox;
        var orient = ph > pw ? 'portrait' : 'landscape';
        if (!doc) doc = new J({ orientation: orient, unit: unid, format: [pw, ph], hotfixes: ['px_scaling'], compress: true });
        else doc.addPage([pw, ph], orient);
        if (sg) {
          // A arte cobre o formato + sangria (escala uniforme, centralizada; o corte cai na margem de segurança).
          var esc = Math.max((fw + 2 * sg) / fw, (fh + 2 * sg) / fh), dw = fw * esc, dh = fh * esc;
          doc.addImage(tela.toDataURL('image/jpeg', 0.97), 'JPEG', pw / 2 - dw / 2, ph / 2 - dh / 2, dw, dh);
          // Faixa branca fora da sangria e marcas de corte nos cantos.
          doc.setFillColor(255, 255, 255);
          doc.rect(0, 0, pw, mc, 'F'); doc.rect(0, ph - mc, pw, mc, 'F'); doc.rect(0, 0, mc, ph, 'F'); doc.rect(pw - mc, 0, mc, ph, 'F');
          doc.setDrawColor(0, 0, 0); doc.setLineWidth(0.25 / 72);
          var g = 1 / 25.4; // 1 mm de folga entre a marca e a sangria
          [[ox, ox], [ox + fw, ox], [ox, ox + fh], [ox + fw, ox + fh]].forEach(function (pt, k) {
            var esq = k % 2 === 0, cima = k < 2;
            doc.line(pt[0], cima ? 0 : ph, pt[0], cima ? mc - g : ph - mc + g);
            doc.line(esq ? 0 : pw, pt[1], esq ? mc - g : pw - mc + g, pt[1]);
          });
        } else {
          doc.addImage(tela.toDataURL('image/jpeg', 0.97), 'JPEG', 0, 0, fw, fh);
        }
        // Mantém os links clicáveis no PDF.
        var k = info.dpi ? 1 / info.dpi : 1;
        Array.prototype.forEach.call(alvo.querySelectorAll('a[href]'), function (a) {
          var r = a.getBoundingClientRect();
          doc.link((r.left - base.left) * k + ox, (r.top - base.top) * k + ox, r.width * k, r.height * k, { url: a.href });
        });
      }
      return doc;
    } finally { m.sair(); }
  }

  /* ---------- PowerPoint editável ---------- */
  function hex(cor) {
    var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(cor || '');
    if (!m) return null;
    if (m[4] !== undefined && Number(m[4]) === 0) return null;
    return [m[1], m[2], m[3]].map(function (n) { return ('0' + Number(n).toString(16)).slice(-2); }).join('').toUpperCase();
  }
  function transparencia(cor) {
    var m = /rgba\([^)]*,\s*([\d.]+)\)/.exec(cor || '');
    return m ? Math.round((1 - Number(m[1])) * 100) : 0;
  }
  var fonteAtual = 'Arial';
  var PX = 1 / 96; // polegadas por pixel (o Painel SMU usa 150 dpi)

  function trechos(el, win) {
    var lista = [];
    (function andar(no) {
      Array.prototype.forEach.call(no.childNodes, function (f) {
        if (f.nodeType === 3) {
          var t = f.nodeValue.replace(/\s+/g, ' ');
          if (!t.trim() && !lista.length) return;
          var st = win.getComputedStyle(f.parentNode);
          if (st.textTransform === 'uppercase') t = t.toUpperCase();
          // Realce: compensa o respiro lateral do realce (padding) com espaços fixos, para o texto
          // do PowerPoint ficar dentro da forma arredondada.
          var sp = f.parentNode.closest ? f.parentNode.closest('span') : null;
          if (sp && sp !== el && el.contains(sp) && hex(win.getComputedStyle(sp).backgroundColor)) {
            var pad = parseFloat(win.getComputedStyle(sp).paddingLeft) || 0;
            var n = Math.max(1, Math.round(pad / (0.278 * (parseFloat(st.fontSize) || 16))));
            var esp = new Array(n + 1).join('\u00A0');
            var nos = []; (function junta(x) { Array.prototype.forEach.call(x.childNodes, function (k) { if (k.nodeType === 3) nos.push(k); else junta(k); }); })(sp);
            if (nos[0] === f) t = esp + t.replace(/^\s+/, '');
            if (nos[nos.length - 1] === f) t = t.replace(/\s+$/, '') + esp;
          }
          var face = faceDoPeso(fonteAtual, st.fontWeight);
          var op = { color: hex(st.color) || '3C3C3B', fontFace: face || undefined, transparency: transparencia(st.color) || undefined, bold: (Number(st.fontWeight) >= 650 && Number(st.fontWeight) < 750) || st.fontWeight === 'bold', italic: st.fontStyle === 'italic' };
          lista.push({ text: t, options: op });
        } else if (f.nodeName === 'BR') {
          if (lista.length) lista[lista.length - 1].options.breakLine = true;
        } else if (f.nodeType === 1) andar(f);
      });
    })(el);
    if (lista.length) lista[lista.length - 1].text = lista[lista.length - 1].text.replace(/[ \t\n]+$/, '');
    if (lista.length) lista[0].text = lista[0].text.replace(/^[ \t\n]+/, '');
    return lista;
  }

  /* Realce no PowerPoint: o marca-texto do PowerPoint é reto e alguns leitores nem mostram.
     Por isso cada linha do realce vira uma forma arredondada atrás do texto, com a mesma cor. */
  function realcesDoTexto(el, win, base, s, P) {
    Array.prototype.forEach.call(el.querySelectorAll('span'), function (sp) {
      var st = win.getComputedStyle(sp);
      var cor = hex(st.backgroundColor);
      if (!cor) return;
      Array.prototype.forEach.call(sp.getClientRects(), function (q) {
        if (q.width < 2 || q.height < 2) return;
        s.addShape(P.ShapeType.roundRect, {
          x: (q.left - base.left) * PX, y: (q.top - base.top) * PX, w: q.width * PX, h: q.height * PX,
          fill: { color: cor }, line: { color: cor, width: 0 }, rectRadius: (q.height / 2) * PX
        });
      });
    });
  }
  /* Fundo com imagem (ex.: as linhas leves da grade na faixa do cabeçalho). */
  async function fundoImagem(el, st, s, x, y, w, h) {
    var m = /url\(["']?([^"')]+)["']?\)/.exec(st.backgroundImage || '');
    if (!m) return;
    try { s.addImage({ data: await paraDataUrl(m[1]), x: x, y: y, w: w, h: h }); } catch (e) { /* segue sem */ }
  }

  async function paraDataUrl(src) {
    var r = await fetch(src, { mode: 'cors' });
    if (!r.ok) throw new Error('imagem');
    var b = await r.blob();
    return new Promise(function (ok) { var f = new FileReader(); f.onload = function () { ok(f.result); }; f.readAsDataURL(b); });
  }

  /* Pesos da Unimed Sans no Office: 700 é "Bold"; ExtraBold e Black são famílias próprias. */
  function faceDoPeso(fonte, peso) {
    if (!/unimed sans/i.test(fonte)) return null;
    peso = Number(peso) || 400;
    if (peso >= 850) return 'Unimed Sans Black';
    if (peso >= 750) return 'Unimed Sans ExtraBold';
    if (peso >= 550 && peso < 650) return 'Unimed Sans SemiBold';
    if (peso <= 320) return 'Unimed Sans Book';
    return null;
  }

  async function pptx(html, nome, info) {
    info = info || {};
    var m = await montar(html, info.largura);
    PX = 1 / (info.dpi || 96);
    try {
      await carregar('pptx');
      var win = m.quadro.contentWindow;
      // Apresentação (ou qualquer peça com [data-x="pagina"]): uma página vira um slide.
      var paginas = Array.prototype.slice.call(m.doc.querySelectorAll('[data-x="pagina"]')).filter(function (p) { return p.getBoundingClientRect().height > 0; });
      var alvos = paginas.length ? paginas : [m.cartao];
      var base = alvos[0].getBoundingClientRect();
      var W = base.width * PX, H = base.height * PX;
      var P = new raiz.PptxGenJS();
      P.defineLayout({ name: 'EMAIL', width: W, height: H });
      P.layout = 'EMAIL';
      P.author = info.autor || 'Unimed Uberlândia';
      P.company = 'Unimed Uberlândia';
      P.title = nome;
      var fonte = info.fonte || 'Arial';
      fonteAtual = fonte;
      for (var pg = 0; pg < alvos.length; pg++) {
      var alvo = alvos[pg];
      base = alvo.getBoundingClientRect();
      var s = P.addSlide();
      s.background = { color: 'FFFFFF' };
      var itens = alvo.querySelectorAll('[data-x]');
      var lista = [alvo].concat(Array.prototype.slice.call(itens));
      for (var i = 0; i < lista.length; i++) {
        var el = lista[i];
        var tipo = el.getAttribute('data-x');
        var r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        var x = (r.left - base.left) * PX, y = (r.top - base.top) * PX, w = r.width * PX, h = r.height * PX;
        var st = win.getComputedStyle(el);

        if (tipo === 'caixa' || tipo === 'email' || tipo === 'peca' || tipo === 'pagina') {
          var cor = hex(st.backgroundColor);
          if (!cor) { await fundoImagem(el, st, s, x, y, w, h); continue; } // ex.: textura por cima da peça
          var raio = parseFloat(st.borderTopLeftRadius) || 0;
          var retoBD = raio > 0 && (parseFloat(st.borderBottomRightRadius) || 0) === 0;
          if (raio > 0) {
            s.addShape(P.ShapeType.roundRect, { x: x, y: y, w: w, h: h, fill: { color: cor }, line: { color: cor, width: 0 }, rectRadius: Math.min(raio, r.height / 2) * PX });
            // Box Unimed: canto inferior direito reto.
            if (retoBD) s.addShape(P.ShapeType.rect, { x: x + w - raio * PX, y: y + h - raio * PX, w: raio * PX, h: raio * PX, fill: { color: cor }, line: { color: cor, width: 0 } });
          } else {
            s.addShape(P.ShapeType.rect, { x: x, y: y, w: w, h: h, fill: { color: cor }, line: { color: cor, width: 0 } });
          }
          await fundoImagem(el, st, s, x, y, w, h);
        } else if (tipo === 'img') {
          try {
            var dado = await paraDataUrl(el.currentSrc || el.src);
            s.addImage({ data: dado, x: x, y: y, w: w, h: h, altText: el.alt || '' });
          } catch (e) { /* imagem indisponível: segue sem ela */ }
        } else if (tipo === 'texto') {
          var partes = trechos(el, win);
          if (!partes.length) continue;
          realcesDoTexto(el, win, base, s, P);
          var pl = parseFloat(st.paddingLeft) || 0, pt = parseFloat(st.paddingTop) || 0, pr = parseFloat(st.paddingRight) || 0, pb = parseFloat(st.paddingBottom) || 0;
          var tam = parseFloat(st.fontSize) || 16;
          var alt = st.lineHeight === 'normal' ? tam * 1.2 : parseFloat(st.lineHeight);
          var link = el.closest('a') || (el.tagName === 'A' ? el : null);
          if (link) partes.forEach(function (p) { p.options.hyperlink = { url: link.href }; });
          var alinhar = /center/.test(st.textAlign) ? 'center' : /right/.test(st.textAlign) ? 'right' : 'left';
          var folga = alinhar === 'left' ? 16 : 0; // folga para a fonte do PowerPoint não quebrar a linha antes
          s.addText(partes, {
            x: x + pl * PX, y: y + pt * PX,
            w: Math.max(0.2, (r.width - pl - pr + folga) * PX), h: Math.max(0.15, (r.height - pt - pb) * PX),
            fontFace: fonte, fontSize: Math.round(tam * 72 * PX * 2) / 2,
            lineSpacing: Math.round(alt * 72 * PX * 10) / 10,
            charSpacing: (parseFloat(st.letterSpacing) || 0) * 72 * PX || undefined,
            align: alinhar,
            valign: el.getAttribute('data-forma') === 'botao' || st.verticalAlign === 'middle' ? 'middle' : 'top',
            margin: 0, fit: 'none', wrap: true, paraSpaceBefore: 0, paraSpaceAfter: 0
          });
        }
      }
      var nota = alvo.getAttribute('data-notas');
      if (nota) s.addNotes(nota);
      else if (info.codigo) s.addNotes('Peça ' + info.codigo + ' gerada no Gerador de Peças da Unimed Uberlândia. Ajustes feitos aqui não alteram o registro oficial.');
      }
      await P.writeFile({ fileName: nome + '.pptx' });
    } finally { m.sair(); }
  }

  /* Arquivo pronto (ex.: Word gerado pelo modelo da cartilha). */
  async function arquivo(blob, nomeArquivo) { baixarBlob(blob, nomeArquivo); }

  raiz.UnimedExportar = { png: png, jpg: jpg, pdf: pdf, pptx: pptx, arquivo: arquivo, carregar: carregar, montar: montar };
})(window);
