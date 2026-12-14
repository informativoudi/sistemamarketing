/* ============================================================
   Importar Word (.docx) e PowerPoint (.pptx) no navegador
   Lê o arquivo sem mudar o texto e devolve:
   - modo "texto" (cartilhas): títulos em linha própria, tópicos com "- ",
     tabelas como "a | b" e imagens como [[imagem N]] no lugar certo;
   - modo "roteiro" (apresentações): "# " para títulos de 1º nível
     (divisórias), "## " para títulos de slide, tópicos com "- ".
   Usa o JSZip que vem com o exportador de PowerPoint.
   ============================================================ */
(function (raiz) {
  'use strict';
  var W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  var A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
  var Pn = 'http://schemas.openxmlformats.org/presentationml/2006/main';
  var R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

  function xml(s) { return new DOMParser().parseFromString(s, 'application/xml'); }
  function attr(n, ns, nome) { return n ? (n.getAttributeNS(ns, nome) || n.getAttribute((ns === W ? 'w:' : ns === R ? 'r:' : '') + nome) || '') : ''; }
  function filhos(n, ns, nome) { return Array.prototype.filter.call(n.childNodes, function (k) { return k.namespaceURI === ns && k.localName === nome; }); }
  function limpo(t) { return String(t || '').replace(/[ \t ]+/g, ' ').trim(); }
  function caminho(base, alvo) {
    if (/^\//.test(alvo)) return alvo.slice(1);
    var partes = base.split('/'); partes.pop();
    alvo.split('/').forEach(function (p) { if (p === '..') partes.pop(); else if (p !== '.') partes.push(p); });
    return partes.join('/');
  }
  async function rels(zip, arq) {
    var f = zip.file(arq.replace(/([^/]+)$/, '_rels/$1.rels'));
    var mapa = {};
    if (!f) return mapa;
    Array.prototype.forEach.call(xml(await f.async('string')).getElementsByTagName('Relationship'), function (r) { mapa[r.getAttribute('Id')] = caminho(arq, r.getAttribute('Target')); });
    return mapa;
  }
  var MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp' };
  async function imagem(zip, caminhoImg, nome) {
    var ext = (caminhoImg.split('.').pop() || '').toLowerCase();
    if (!MIME[ext]) return null; // EMF/WMF/SVG: ficam de fora (o navegador não desenha EMF)
    var f = zip.file(caminhoImg); if (!f) return null;
    var b64 = await f.async('base64');
    var src = 'data:' + MIME[ext] + ';base64,' + b64;
    var dim = await new Promise(function (ok) { var i = new Image(); i.onload = function () { ok({ w: i.naturalWidth, h: i.naturalHeight }); }; i.onerror = function () { ok(null); }; i.src = src; });
    if (!dim || dim.w < 40 || dim.h < 40) return null; // ícones e marcadores minúsculos não entram
    return { arquivo: src, nome: nome, w: dim.w, h: dim.h };
  }

  /* ---------- Word ---------- */
  async function lerDocx(zip, modo) {
    var doc = xml(await zip.file('word/document.xml').async('string'));
    var nomes = {};
    var est = zip.file('word/styles.xml');
    if (est) Array.prototype.forEach.call(xml(await est.async('string')).getElementsByTagNameNS(W, 'style'), function (s) {
      var n = s.getElementsByTagNameNS(W, 'name')[0];
      nomes[attr(s, W, 'styleId')] = n ? attr(n, W, 'val') : '';
    });
    var mapa = await rels(zip, 'word/document.xml');
    var saida = [], imagens = [], titulo = '';
    function textoDe(p) {
      var t = '';
      Array.prototype.forEach.call(p.getElementsByTagNameNS(W, '*'), function (n) {
        if (n.localName === 't') t += n.textContent;
        else if (n.localName === 'tab' || n.localName === 'br') t += ' ';
      });
      return limpo(t);
    }
    function nivelTitulo(p, t) {
      var ps = p.getElementsByTagNameNS(W, 'pStyle')[0];
      var nm = (nomes[attr(ps, W, 'val')] || attr(ps, W, 'val') || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      if (/^title$|^titulo$/.test(nm)) return 0;
      var m = /(?:heading|titulo)\s*(\d)/.exec(nm);
      if (m) return Number(m[1]);
      var runs = Array.prototype.filter.call(p.getElementsByTagNameNS(W, 'r'), function (r) { return r.getElementsByTagNameNS(W, 't').length; });
      var negrito = runs.length && runs.every(function (r) { var b = r.getElementsByTagNameNS(W, 'b')[0]; return b && attr(b, W, 'val') !== '0' && attr(b, W, 'val') !== 'false'; });
      return negrito && t.length <= 90 && !/[.;,:]$/.test(t) ? 2 : -1;
    }
    async function paragrafo(p) {
      // Imagens no parágrafo: viram [[imagem N]] na mesma posição.
      var blips = p.getElementsByTagNameNS(A, 'blip');
      for (var i = 0; i < blips.length; i++) {
        var alvo = mapa[attr(blips[i], R, 'embed')];
        var im = alvo ? await imagem(zip, alvo, 'Imagem do Word ' + (imagens.length + 1)) : null;
        if (im) { imagens.push(im); saida.push('\n[[imagem ' + imagens.length + ']]\n'); }
      }
      var t = textoDe(p);
      if (!t) return;
      var nv = nivelTitulo(p, t);
      var lista = p.getElementsByTagNameNS(W, 'numPr').length > 0 || /list|lista/i.test(nomes[attr(p.getElementsByTagNameNS(W, 'pStyle')[0], W, 'val')] || '');
      if (nv === 0 && !titulo) { titulo = t; return; } // o título vai para o campo Título, não se repete no texto
      if (nv >= 0) {
        var limpoT = t.replace(/[.:]$/, '');
        if (modo === 'roteiro') saida.push('\n' + (nv <= 1 ? '# ' : '## ') + limpoT + '\n');
        else saida.push('\n' + limpoT + '\n');
      } else if (lista) saida.push('- ' + t);
      else saida.push('\n' + t + '\n');
    }
    // Cabeçalho padrão (Nominação, Área, Classificação, datas, versão): pode estar no cabeçalho
    // da página ou numa tabela no começo do texto. Os valores vão para os campos do cabeçalho,
    // que continuam editáveis; a tabela não se repete no conteúdo.
    var ficha = {};
    var ROTULOS = [
      ['nominacao', /^(nominacao|nome do documento|titulo do documento)/],
      ['donoProcesso', /^(area|dono do processo|setor|gerencia responsavel)/],
      ['classificacao', /^classificacao/],
      ['dataAprovacao', /(1a|primeira|1º|1ª)?\s*aprovacao/],
      ['dataRevisao', /(ultima )?revisao/],
      ['versao', /^versao/]
    ];
    function semAc(t) { return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^data d[ae] /, ''); }
    function lerFicha(tbl) {
      var achou = 0, cels = [];
      Array.prototype.forEach.call(tbl.getElementsByTagNameNS(W, 'tc'), function (tc) { cels.push(filhos(tc, W, 'p').map(textoDe).filter(Boolean)); });
      cels.forEach(function (ps, i) {
        if (!ps.length) return;
        var rotulo = ps[0], valor = ps.slice(1).join(' ');
        var m2 = /^([^:]{3,40}):\s*(.+)$/.exec(rotulo);
        if (!valor && m2) { rotulo = m2[1]; valor = m2[2]; }
        var chave = null;
        ROTULOS.some(function (r) { if (r[1].test(semAc(rotulo))) { chave = r[0]; return true; } return false; });
        if (!chave || ficha[chave]) return;
        if (!valor && cels[i + 1] && cels[i + 1].length) {
          var prox = cels[i + 1].join(' ');
          if (!ROTULOS.some(function (r) { return r[1].test(semAc(prox)); })) valor = prox;
        }
        achou++;
        valor = limpo(valor).replace(/^[—–-]$/, '');
        if (valor) ficha[chave] = valor;
      });
      return achou >= 2;
    }
    for (var hx in zip.files) {
      if (!/^word\/header\d*\.xml$/.test(hx)) continue;
      var hd = xml(await zip.file(hx).async('string'));
      Array.prototype.forEach.call(hd.getElementsByTagNameNS(W, 'tbl'), lerFicha);
    }
    var corpo = doc.getElementsByTagNameNS(W, 'body')[0];
    var nos = Array.prototype.slice.call(corpo.childNodes);
    for (var k = 0; k < nos.length; k++) {
      var n = nos[k];
      if (n.localName === 'p') await paragrafo(n);
      else if (n.localName === 'tbl') {
        if (lerFicha(n)) continue; // é a tabela do cabeçalho
        Array.prototype.forEach.call(n.getElementsByTagNameNS(W, 'tr'), function (tr) {
          var cel = filhos(tr, W, 'tc').map(function (tc) { return filhos(tc, W, 'p').map(textoDe).filter(Boolean).join(' '); }).filter(Boolean);
          if (cel.length) saida.push('\n' + cel.join(' | ') + '\n');
        });
      } else if (n.localName === 'sdt') {
        var ps = n.getElementsByTagNameNS(W, 'p');
        for (var j = 0; j < ps.length; j++) await paragrafo(ps[j]);
      }
    }
    // Datas no formato do campo (aaaa-mm-dd)
    ['dataAprovacao', 'dataRevisao'].forEach(function (k) {
      var m = ficha[k] && /(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/.exec(ficha[k]);
      if (m) ficha[k] = (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
      else delete ficha[k];
    });
    return { texto: saida.join('\n').replace(/\n{3,}/g, '\n\n').trim(), titulo: titulo || ficha.nominacao || '', imagens: imagens, ficha: ficha };
  }

  /* ---------- PowerPoint ---------- */
  async function lerPptx(zip, modo) {
    var pres = xml(await zip.file('ppt/presentation.xml').async('string'));
    var mapaPres = await rels(zip, 'ppt/presentation.xml');
    var ids = Array.prototype.map.call(pres.getElementsByTagNameNS(Pn, 'sldId'), function (s) { return mapaPres[attr(s, R, 'id')]; }).filter(Boolean);
    var saida = [], imagens = [], titulo = '', subtitulo = '';
    function paras(sp) {
      return Array.prototype.map.call(sp.getElementsByTagNameNS(A, 'p'), function (p) {
        var t = limpo(Array.prototype.map.call(p.getElementsByTagNameNS(A, 't'), function (x) { return x.textContent; }).join(''));
        var pPr = p.getElementsByTagNameNS(A, 'pPr')[0];
        var bullet = !!(pPr && (pPr.getElementsByTagNameNS(A, 'buChar').length || pPr.getElementsByTagNameNS(A, 'buAutoNum').length || Number(pPr.getAttribute('lvl') || 0) > 0));
        var semBullet = !!(pPr && pPr.getElementsByTagNameNS(A, 'buNone').length);
        return { t: t, bullet: bullet, semBullet: semBullet };
      }).filter(function (x) { return x.t; });
    }
    for (var i = 0; i < ids.length; i++) {
      var arq = ids[i];
      var f = zip.file(arq); if (!f) continue;
      var sl = xml(await f.async('string'));
      var mapa = await rels(zip, arq);
      var tit = '', sub = '', corpo = [], fotos = 0;
      var sps = sl.getElementsByTagNameNS(Pn, 'sp');
      Array.prototype.forEach.call(sps, function (sp) {
        var ph = sp.getElementsByTagNameNS(Pn, 'ph')[0];
        var tipo = ph ? (ph.getAttribute('type') || 'body') : 'texto';
        var ps = paras(sp);
        if (!ps.length) return;
        if (tipo === 'title' || tipo === 'ctrTitle') { tit = ps.map(function (x) { return x.t; }).join(' '); return; }
        if (tipo === 'subTitle') { sub = ps.map(function (x) { return x.t; }).join(' '); return; }
        if (tipo === 'sldNum' || tipo === 'dt' || tipo === 'ftr') return;
        var corpoPh = tipo === 'body' || tipo === 'obj';
        ps.forEach(function (x) { corpo.push({ t: x.t, item: x.bullet || (corpoPh && !x.semBullet && ps.length > 1 && x.t.length < 220) }); });
      });
      Array.prototype.forEach.call(sl.getElementsByTagNameNS(A, 'tbl'), function (tb) {
        Array.prototype.forEach.call(tb.getElementsByTagNameNS(A, 'tr'), function (tr) {
          var cel = filhos(tr, A, 'tc').map(function (tc) { return limpo(Array.prototype.map.call(tc.getElementsByTagNameNS(A, 't'), function (x) { return x.textContent; }).join(' ')); }).filter(Boolean);
          if (cel.length) corpo.push({ t: cel.join(' | '), item: false });
        });
      });
      if (modo !== 'roteiro') {
        var blips = sl.getElementsByTagNameNS(A, 'blip');
        for (var b = 0; b < blips.length; b++) {
          var alvo = mapa[attr(blips[b], R, 'embed')];
          var im = alvo && /media\//.test(alvo) ? await imagem(zip, alvo, 'Imagem do slide ' + (i + 1)) : null;
          if (im) { imagens.push(im); fotos++; corpo.push({ t: '[[imagem ' + imagens.length + ']]', img: true }); }
        }
      }
      // 1º slide com título de capa: vira título/subtítulo da peça.
      if (i === 0 && sl.getElementsByTagNameNS(Pn, 'ph').length && Array.prototype.some.call(sl.getElementsByTagNameNS(Pn, 'ph'), function (p) { return p.getAttribute('type') === 'ctrTitle'; })) {
        titulo = tit; subtitulo = sub;
        if (modo === 'roteiro') continue;
      }
      var bloco = [];
      if (tit) bloco.push(modo === 'roteiro' ? (!corpo.length && !fotos ? '# ' : '## ') + tit : tit);
      if (sub && modo === 'roteiro') bloco.push(sub);
      corpo.forEach(function (x) {
        if (x.img) { bloco.push(x.t); return; }
        bloco.push(x.item && !/^\d+[.)]\s/.test(x.t) ? '- ' + x.t : x.t);
      });
      if (bloco.length) saida.push(bloco.reduce(function (acc, l, k) {
        if (!k) return l;
        var ant = bloco[k - 1];
        var item = function (z) { return /^(- |\d+[.)]\s)/.test(z); };
        var junta = item(l) && item(ant);
        return acc + (junta ? '\n' : '\n\n') + l;
      }, ''));
    }
    return { texto: saida.join('\n\n').replace(/\n{3,}/g, '\n\n').trim(), titulo: titulo, subtitulo: subtitulo, imagens: imagens };
  }

  async function ler(arquivo, opcoes) {
    opcoes = opcoes || {};
    var zip = await raiz.JSZip.loadAsync(await arquivo.arrayBuffer());
    if (zip.file('ppt/presentation.xml')) return lerPptx(zip, opcoes.modo);
    if (zip.file('word/document.xml')) return lerDocx(zip, opcoes.modo);
    throw new Error('o arquivo não é Word (.docx) nem PowerPoint (.pptx)');
  }

  raiz.UnimedImportar = { ler: ler };
})(window);
