/* ============================================================
   Editor visual · o texto aparece já formatado, sem os códigos
   O campo original (textarea/input) continua sendo a fonte do texto,
   com as marcas de sempre:  **negrito**  *itálico*  ==(cor)realce==
   >>(cor) parágrafo em box   # divisória / ## título de slide   [[imagem N]]
   Por cima dele fica um editor "contenteditable" que mostra o resultado.
   Cada mudança no editor volta para o campo (e o campo avisa o sistema
   como antes); cada mudança no campo feita por outra parte do sistema
   (importar Word, inserir imagem, rascunho, barra de formatação) redesenha
   o editor. A seleção do editor é espelhada no campo, por isso a barra de
   formatação e os botões que já existiam continuam funcionando.
   ============================================================ */
(function (raiz) {
  'use strict';

  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  var RE_BOX = /^>>(?:\(([a-z0-9-]+)\))?[ \t]*/i;
  var RE_IMG = /^\[\[\s*imagem\s+(\d+)\s*\]\]$/i;

  /* ---------- marcas → HTML ---------- */
  var RE_INLINE = /(\*\*(?=\S)([\s\S]+?)\*\*)|(==\(([a-z0-9-]+)\)([\s\S]+?)==)|(==(?!\()([\s\S]+?)==)|((?:^|(?=[^*\w]))\*(?=[^\s*])([^*\n]+?)\*(?!\*))|(\[\[\s*imagem\s+(\d+)\s*\]\])|(\^\^\(([a-z0-9-]+)\)([\s\S]+?)\^\^)/;
  function inline(t, op) {
    var out = '';
    while (t) {
      var m = RE_INLINE.exec(t);
      if (!m) { out += esc(t); break; }
      var ini = m.index, txt = m[0];
      // itálico: o grupo pode ter pego um caractere antes do asterisco
      if (m[8] && txt.charAt(0) !== '*') { ini += 1; txt = txt.slice(1); }
      out += esc(t.slice(0, ini));
      if (m[1]) out += '<b>' + inline(m[2], op) + '</b>';
      else if (m[3]) out += marca(m[4], inline(m[5], op), op);
      else if (m[6]) out += marca('', inline(m[7], op), op);
      else if (m[8]) out += '<i>' + inline(m[9], op) + '</i>';
      else if (m[10]) out += '<span class="ev-img" contenteditable="false" data-img="' + m[11] + '">Imagem ' + m[11] + '</span>';
      else if (m[12]) { var ct = corTexto(m[13]); out += '<span data-cor-texto="' + esc(m[13]) + '" style="color:' + ct + '">' + inline(m[14], op) + '</span>'; }
      t = t.slice(ini + txt.length);
    }
    return out;
  }
  function paleta() { return (raiz.UnimedMotor && raiz.UnimedMotor.PALETA) || []; }
  function corDe(op, id) {
    var l = (op.realces && op.realces.length ? op.realces : []).concat(paleta());
    var r = l.filter(function (x) { return x.id === id; })[0] || l[0];
    return r || { fundo: '#cde3bb', texto: '#00401a' };
  }
  function corTexto(id) {
    var c = paleta().filter(function (x) { return x.id === id; })[0];
    if (!c) return /^#[0-9a-f]{6}$/i.test(id) ? id : 'inherit';
    return c.id === 'branco' ? '#9aa5a3' : c.fundo; // branco aparece cinza-claro no editor, para dar para ler
  }
  function marca(id, html, op) {
    var r = corDe(op, id);
    return '<mark data-cor="' + esc(id || '') + '" style="background:' + r.fundo + ';color:' + r.texto + '">' + html + '</mark>';
  }

  function paraHtml(v, op) {
    if (op.linha) return inline(String(v || '').replace(/\n/g, ' '), op) || '';
    var blocos = String(v || '').replace(/\r\n?/g, '\n').split(/\n[ \t]*\n/);
    return blocos.map(function (b) {
      b = b.replace(/^\n+|\n+$/g, '');
      var attrs = '', m;
      if ((m = RE_BOX.exec(b)) && op.box) {
        var r = corDe(op, m[1]);
        attrs = ' data-box="' + esc(m[1] || '') + '" style="background:' + r.fundo + '"';
        b = b.slice(m[0].length);
      } else if (op.titulos && (m = /^(#{1,2})[ \t]+(?=\S)/.exec(b)) && b.indexOf('\n') < 0) {
        attrs = ' data-h="' + m[1].length + '"';
        b = b.slice(m[0].length);
      }
      if (RE_IMG.test(b.trim())) return '<div class="ev-b ev-b-img"' + attrs + '>' + inline(b.trim(), op) + '</div>';
      var html = b.split('\n').map(function (l) { return inline(l, op); }).join('<br>');
      return '<div class="ev-b"' + attrs + '>' + (html || '<br>') + '</div>';
    }).join('');
  }

  /* ---------- HTML → marcas (com a posição de pontos do editor) ----------
     pontos: [{no, off}] → devolve as posições deles no texto.
     dentro: true = ponto na borda de um negrito/realce fica do lado de dentro das marcas
     (cursor); false = seleção que cobre o trecho inteiro passa a incluir as marcas
     (assim a barra sabe tirar a formatação). */
  function serializar(raizEd, pontos, op, dentro) {
    pontos = pontos || [];
    function trecho(no) {
      var s = '', marcas = {};
      function aqui(n2, off) { pontos.forEach(function (p, i) { if (p.no === n2 && p.off === off && marcas[i] == null) marcas[i] = s.length; }); }
      var filhos = no.childNodes;
      for (var i = 0; i < filhos.length; i++) {
        aqui(no, i);
        var f = filhos[i];
        if (f.nodeType === 3) {
          var t = f.nodeValue.replace(/ /g, ' ').replace(/​/g, '');
          if (op.linha) t = t.replace(/\n/g, ' ');
          pontos.forEach(function (p, k) { if (p.no === f && marcas[k] == null) marcas[k] = s.length + Math.min(p.off, t.length); });
          s += t;
        } else if (f.nodeType === 1) {
          var tag = f.nodeName;
          if (tag === 'BR') {
            if (op.linha) { s += ' '; continue; }
            var resto = Array.prototype.slice.call(filhos, i + 1).some(function (x) { return x.nodeType === 1 || (x.nodeValue || '').length; });
            if (resto) s += '\n';
          } else if (f.classList && f.classList.contains('ev-img')) {
            pontos.forEach(function (p, k) { if (p.no === f && marcas[k] == null) marcas[k] = s.length; });
            s += '[[imagem ' + f.getAttribute('data-img') + ']]';
          } else if (tag === 'DIV' || tag === 'P' || tag === 'LI') {
            if (s && !/\n$/.test(s)) s += '\n';
            var r0 = trecho(f), b0 = s.length;
            Object.keys(r0.m).forEach(function (k) { if (marcas[k] == null) marcas[k] = b0 + r0.m[k]; });
            s += r0.s;
          } else {
            var ab = '', fe = '';
            var st = f.style || {};
            if (tag === 'B' || tag === 'STRONG' || st.fontWeight === 'bold' || Number(st.fontWeight) >= 600) ab = fe = '**';
            else if (tag === 'I' || tag === 'EM' || st.fontStyle === 'italic') ab = fe = '*';
            else if (tag === 'MARK') { var c = f.getAttribute('data-cor'); ab = c ? '==(' + c + ')' : '=='; fe = '=='; }
            else if (f.getAttribute && f.getAttribute('data-cor-texto')) { ab = '^^(' + f.getAttribute('data-cor-texto') + ')'; fe = '^^'; }
            var sub = trecho(f), base = s.length;
            var esq = sub.s.match(/^\s*/)[0], dir = sub.s.match(/\s*$/)[0];
            var miolo = sub.s.slice(esq.length, sub.s.length - dir.length);
            if (!ab || !miolo) { Object.keys(sub.m).forEach(function (k) { if (marcas[k] == null) marcas[k] = base + sub.m[k]; }); s += sub.s; continue; }
            var L = esq.length, R = sub.s.length - dir.length;
            Object.keys(sub.m).forEach(function (k) {
              var v = sub.m[k], w;
              if (v < L) w = v;
              else if (v === L) w = dentro ? L + ab.length : L;
              else if (v < R) w = v + ab.length;
              else if (v === R) w = dentro ? v + ab.length : v + ab.length + fe.length;
              else w = v + ab.length + fe.length;
              if (marcas[k] == null) marcas[k] = base + w;
            });
            s += esq + ab + miolo + fe + dir;
          }
        }
      }
      aqui(no, filhos.length);
      return { s: s, m: marcas };
    }

    var pos = pontos.map(function () { return null; });
    if (op.linha) {
      var u = trecho(raizEd);
      Object.keys(u.m).forEach(function (k) { pos[k] = u.m[k]; });
      return { texto: u.s, pos: pos };
    }
    // Blocos: filhos de primeiro nível. Texto solto no primeiro nível vira bloco próprio.
    var blocos = [], solto = null;
    Array.prototype.forEach.call(raizEd.childNodes, function (n, i) {
      var bloco = n.nodeType === 1 && /^(DIV|P|H\d|UL|OL|BLOCKQUOTE)$/.test(n.nodeName);
      if (bloco) { solto = null; blocos.push({ el: n, i: i }); }
      else { if (!solto) { solto = { nos: [], i: i }; blocos.push(solto); } solto.nos.push(n); }
    });
    var saida = '';
    blocos.forEach(function (b, bi) {
      var r = trecho(b.el || { childNodes: b.nos });
      var pre = '';
      if (b.el && b.el.hasAttribute('data-box')) pre = '>>(' + (b.el.getAttribute('data-box') || op.boxPadrao || 'verde') + ') ';
      else if (b.el && /^[12]$/.test(b.el.getAttribute('data-h') || '')) pre = b.el.getAttribute('data-h') === '1' ? '# ' : '## ';
      var corpo = r.s.replace(/\n+$/, '');
      var vazio = !corpo.trim();
      var sep = saida ? '\n\n' : '';
      var base = saida.length + sep.length + pre.length;
      Object.keys(r.m).forEach(function (k) { if (pos[k] === null) pos[k] = base + Math.min(r.m[k], corpo.length); });
      pontos.forEach(function (p, k) { if (p.no === raizEd && p.off === b.i && pos[k] === null) pos[k] = saida.length + sep.length; });
      if (b.el) pontos.forEach(function (p, k) { if (p.no === b.el && pos[k] === null) pos[k] = base; });
      if (!vazio || pre) saida += sep + pre + corpo;
    });
    pontos.forEach(function (p, k) { if (pos[k] === null) pos[k] = saida.length; });
    return { texto: saida, pos: pos };
  }

  /* ---------- descritores originais (o campo continua funcionando como antes) ---------- */
  function descritor(campo) {
    var proto = campo.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    return Object.getOwnPropertyDescriptor(proto, 'value');
  }

  function criar(campo, opcoes) {
    var op = Object.assign({ realces: [], box: false, titulos: false, linha: campo.tagName !== 'TEXTAREA' }, opcoes || {});
    var D = descritor(campo);
    var setSel = campo.setSelectionRange.bind(campo);
    var focoOriginal = campo.focus.bind(campo);
    function lerValor() { return D.get.call(campo); }
    function gravarValor(v) { D.set.call(campo, v); }

    var ed = document.createElement('div');
    ed.className = 'ev' + (op.linha ? ' ev-linha' : '');
    ed.contentEditable = 'true';
    ed.setAttribute('role', 'textbox');
    if (!op.linha) ed.setAttribute('aria-multiline', 'true');
    ed.setAttribute('spellcheck', 'true');
    ed.setAttribute('lang', 'pt-BR');
    if (campo.placeholder) ed.setAttribute('data-placeholder', campo.placeholder);
    if (campo.id) {
      var rot = document.querySelector('label[for="' + campo.id + '"]');
      if (rot) { if (!rot.id) rot.id = campo.id + '-rotulo'; ed.setAttribute('aria-labelledby', rot.id); }
    }
    campo.classList.add('ev-fonte');
    campo.parentNode.insertBefore(ed, campo.nextSibling);

    var registro = [], interno = false, vendoCodigo = false;

    function mapear() {
      var nos = [], w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
      while (w.nextNode()) {
        var n = w.currentNode;
        if (n.nodeType === 3) nos.push({ no: n, tam: n.nodeValue.length });
        else if (n.classList.contains('ev-img')) nos.push({ no: n, img: true });
        else if (n.classList.contains('ev-b') && !n.textContent) nos.push({ no: n, vazio: true });
      }
      var res = serializar(ed, nos.map(function (x) { return { no: x.no, off: 0 }; }), op, true);
      registro = nos.map(function (x, i) { x.ini = res.pos[i]; return x; });
    }
    function desenhar() {
      ed.innerHTML = paraHtml(lerValor(), op);
      mapear();
      ed.classList.toggle('ev-vazio', !lerValor());
    }

    function pontoDe(posicao) {
      // posição no texto → (nó, deslocamento) no editor
      for (var i = 0; i < registro.length; i++) {
        var r = registro[i];
        if (r.ini == null) continue;
        if (r.img) {
          var pai = r.no.parentNode, ix = Array.prototype.indexOf.call(pai.childNodes, r.no);
          if (posicao <= r.ini) return { no: pai, off: ix };
          var fimImg = r.ini + ('[[imagem ' + r.no.getAttribute('data-img') + ']]').length;
          if (posicao <= fimImg) return { no: pai, off: ix + 1 };
          continue;
        }
        if (r.vazio) { if (posicao <= r.ini) return { no: r.no, off: 0 }; continue; }
        if (posicao < r.ini) return { no: r.no, off: 0 };
        if (posicao <= r.ini + r.tam) return { no: r.no, off: posicao - r.ini };
      }
      var ult = registro[registro.length - 1];
      if (ult && !ult.img && !ult.vazio) return { no: ult.no, off: ult.tam };
      if (ult && ult.vazio) return { no: ult.no, off: 0 };
      return { no: ed, off: ed.childNodes.length };
    }

    function colocarCursor(a, b) {
      var s = window.getSelection(); if (!s) return;
      try {
        var p1 = pontoDe(a), p2 = b === a ? p1 : pontoDe(b);
        var r = document.createRange();
        r.setStart(p1.no, p1.off); r.setEnd(p2.no, p2.off);
        s.removeAllRanges(); s.addRange(r);
      } catch (e) { /* posição fora do texto: deixa como está */ }
    }

    function selecaoNoTexto() {
      var s = window.getSelection();
      if (!s || !s.rangeCount || !ed.contains(s.anchorNode)) return null;
      var r = s.getRangeAt(0);
      var res = serializar(ed, [{ no: r.startContainer, off: r.startOffset }, { no: r.endContainer, off: r.endOffset }], op, r.collapsed);
      return { texto: res.texto, ini: res.pos[0] == null ? res.texto.length : res.pos[0], fim: res.pos[1] == null ? res.texto.length : res.pos[1] };
    }

    /* desfazer/refazer próprios (o redesenho apaga o histórico do navegador) */
    var hist = [], futuro = [], ultimoHist = 0;
    function guardar(forcar) {
      var v = lerValor(), agora = Date.now();
      if (hist.length && hist[hist.length - 1].v === v) return;
      if (!forcar && hist.length && agora - ultimoHist < 700) hist[hist.length - 1] = { v: v, s: campo.selectionStart };
      else hist.push({ v: v, s: campo.selectionStart });
      if (hist.length > 200) hist.shift();
      ultimoHist = agora; futuro = [];
    }

    function avisar() {
      interno = true;
      try { campo.dispatchEvent(new Event('input', { bubbles: true })); } finally { interno = false; }
    }

    function sincronizar() {
      var r = selecaoNoTexto() || (function () { var x = serializar(ed, [], op); return { texto: x.texto, ini: x.texto.length, fim: x.texto.length }; })();
      if (r.texto === lerValor()) { setSel(r.ini, r.fim); return; }
      gravarValor(r.texto);
      setSel(r.ini, r.fim);
      mapear();
      ed.classList.toggle('ev-vazio', !r.texto);
      guardar(false);
      avisar();
    }

    /* o resto do sistema mexe no campo como sempre; o editor acompanha */
    Object.defineProperty(campo, 'value', {
      configurable: true,
      get: function () { return lerValor(); },
      set: function (v) {
        gravarValor(v);
        if (!interno) { desenhar(); guardar(true); }
      }
    });
    campo.setSelectionRange = function (a, b, d) {
      setSel(a, b, d);
      if (!interno && !vendoCodigo) colocarCursor(a, b == null ? a : b);
    };
    campo.focus = function () { if (vendoCodigo) focoOriginal(); else ed.focus(); };
    campo.addEventListener('input', function () { if (!interno && vendoCodigo) desenhar(); });

    ed.addEventListener('input', function () { if (!interno) sincronizar(); });
    document.addEventListener('selectionchange', function () {
      if (interno || vendoCodigo || document.activeElement !== ed) return;
      var r = selecaoNoTexto(); if (r && r.texto === lerValor()) setSel(r.ini, r.fim);
    });

    // Mudança feita pela barra: troca o valor e põe a seleção no lugar
    function trocar(v, a, b) {
      guardar(true);
      campo.value = v; // redesenha
      campo.setSelectionRange(a, b == null ? a : b);
      avisar();
      guardar(true);
    }

    ed.addEventListener('keydown', function (e) {
      var k = e.key;
      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        var kl = k.toLowerCase();
        if (kl === 'b' || kl === 'i') {
          e.preventDefault();
          sincronizar();
          campo.dispatchEvent(new KeyboardEvent('keydown', { key: kl, ctrlKey: true, bubbles: true }));
          return;
        }
        if (kl === 'z' || kl === 'y') {
          e.preventDefault(); sincronizar();
          var refazer = kl === 'y' || e.shiftKey;
          if (refazer) { var f = futuro.pop(); if (!f) return; hist.push(f); interno = false; campo.value = f.v; campo.setSelectionRange(f.s, f.s); avisar(); }
          else {
            if (hist.length < 2) return;
            futuro.push(hist.pop()); var h = hist[hist.length - 1];
            gravarValor(h.v); desenhar(); campo.setSelectionRange(h.s, h.s); avisar();
          }
          return;
        }
      }
      if (k === 'Enter') {
        if (op.linha) { e.preventDefault(); return; }
        if (e.shiftKey) { e.preventDefault(); document.execCommand('insertLineBreak'); return; }
        sincronizar();
        var v = lerValor(), p = campo.selectionStart, pf = campo.selectionEnd;
        if (p !== pf) return; // deixa o navegador apagar e quebrar
        // bloco atual
        var iniB = v.lastIndexOf('\n\n', p - 1); iniB = iniB < 0 ? 0 : iniB + 2;
        var fimB = v.indexOf('\n\n', p); fimB = fimB < 0 ? v.length : fimB;
        var bloco = v.slice(iniB, fimB);
        var iniL = v.lastIndexOf('\n', p - 1) + 1; if (iniL < iniB) iniL = iniB;
        var fimL = v.indexOf('\n', p); if (fimL < 0 || fimL > fimB) fimL = fimB;
        var linha = v.slice(iniL, fimL).replace(RE_BOX, '');
        var emBox = RE_BOX.test(bloco), emLista = /^\s*(-|\d+[.)])\s/.test(linha);
        e.preventDefault();
        if ((emBox || emLista) && /^\s*(-|\d+[.)])?\s*$/.test(linha) && iniL > iniB) {
          // linha vazia no fim do box/lista: sai para um parágrafo novo
          var antes = v.slice(0, iniL - 1), depois = v.slice(fimL).replace(/^\n/, '');
          trocar(antes + '\n\n' + depois, antes.length + 2);
          if (!depois) { gravarValor(antes + '\n\n'); }
          return;
        }
        if (emLista) {
          var mm = /^\s*(-|\d+)([.)])?\s/.exec(linha);
          var prox = mm[1] === '-' ? '- ' : (Number(mm[1]) + 1) + (mm[2] || '.') + ' ';
          trocar(v.slice(0, p) + '\n' + prox + v.slice(p), p + 1 + prox.length);
          return;
        }
        if (emBox) { trocar(v.slice(0, p) + '\n' + v.slice(p), p + 1); return; }
        // parágrafo novo
        var a2 = v.slice(0, p).replace(/[ \t]+$/, ''), d2 = v.slice(p).replace(/^[ \t]+/, '');
        var novo = a2 + '\n\n' + d2;
        trocar(novo, a2.length + 2);
        if (!d2) {
          // cursor num bloco vazio novo no fim
          gravarValor(novo); ed.appendChild(document.createElement('div')).className = 'ev-b';
          ed.lastChild.innerHTML = '<br>';
          var r = document.createRange(); r.setStart(ed.lastChild, 0); r.collapse(true);
          var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        }
        return;
      }
      if (k === 'Backspace' && !op.linha) {
        sincronizar();
        var v2 = lerValor(), q = campo.selectionStart;
        if (q === campo.selectionEnd && q > 0 && v2.slice(q - 2, q) === '\n\n') {
          // junta com o bloco anterior (o navegador às vezes deixa o bloco vazio pendurado)
          e.preventDefault();
          var antes2 = v2.slice(0, q - 2), dep2 = v2.slice(q).replace(RE_BOX, '');
          trocar(antes2 + (antes2 && dep2 && !/\s$/.test(antes2) ? ' ' : '') + dep2, antes2.length + (antes2 && dep2 && !/\s$/.test(antes2) ? 1 : 0));
        }
      }
    });

    // Colar e soltar: sempre como texto. Códigos colados (de textos antigos) viram formatação.
    function colarTexto(t) {
      sincronizar();
      t = String(t || '').replace(/\r\n?/g, '\n');
      if (op.linha) t = t.replace(/\n+/g, ' ');
      var v = lerValor(), a = campo.selectionStart, b = campo.selectionEnd;
      trocar(v.slice(0, a) + t + v.slice(b), a + t.length);
    }
    ed.addEventListener('paste', function (e) {
      var t = e.clipboardData && e.clipboardData.getData('text/plain');
      if (t == null) return;
      e.preventDefault(); colarTexto(t);
    });
    ed.addEventListener('drop', function (e) {
      var t = e.dataTransfer && e.dataTransfer.getData('text/plain');
      if (!t) { e.preventDefault(); return; }
      e.preventDefault();
      if (document.caretRangeFromPoint) { var r = document.caretRangeFromPoint(e.clientX, e.clientY); if (r) { var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); } }
      colarTexto(t);
    });
    ed.addEventListener('blur', function () { sincronizar(); });

    // "Ver códigos": mostra o campo original, para quem prefere escrever com as marcas
    function verCodigo(sim) {
      vendoCodigo = !!sim;
      campo.classList.toggle('ev-fonte', !vendoCodigo);
      ed.hidden = vendoCodigo;
      if (!vendoCodigo) desenhar();
    }

    desenhar(); guardar(true);
    campo._editorVisual = { editor: ed, desenhar: desenhar, verCodigo: verCodigo, sincronizar: sincronizar };
    return campo._editorVisual;
  }

  raiz.UnimedEditor = { criar: criar, paraHtml: paraHtml, serializar: serializar };
})(window);
