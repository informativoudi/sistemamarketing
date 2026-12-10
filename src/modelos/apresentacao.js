/* ============================================================
   Modelo · Apresentação (slides 1920 × 1080)
   O Design escreve o roteiro em texto e o modelo monta os slides
   com as estruturas da marca. Cada slide é uma [data-x="pagina"]:
   o PowerPoint sai com um slide por página e textos editáveis.

   Roteiro:
     # Nome da seção            → divisória (numerada na ordem)
     ## Título do slide         → slide de conteúdo; o tipo vem do que vem abaixo:
        parágrafos              → texto
        - itens                 → lista (duas colunas a partir de 6 itens)
        14.618 | clientes       → indicadores (2 a 6 cartões)
        > frase  /  — autor     → citação
   Capa e encerramento saem dos campos do formulário.

   Visual:
   - "Humano por natureza": Key Art 2027 (petróleo, mosaico, título misto, ponto laranja);
   - "Institucional": verde da marca, sem mosaico, para reuniões e relatórios.
   ============================================================ */
(function (raiz) {
  'use strict';

  var W = 1920, H = 1080, MX = 128;

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function url(base, caminho) {
    if (!caminho) return '';
    if (/^(https?:|data:)/.test(caminho)) return caminho;
    return (base || '').replace(/\/?$/, '/') + caminho.replace(/^\//, '');
  }
  function limpar(v) { return String(v == null ? '' : v).replace(/[ \t]+/g, ' ').trim(); }
  function puro(t) { return String(t || '').replace(/\*\*([\s\S]+?)\*\*/g, '$1').replace(/(^|[^*\w])\*(?=\S)([^*\n]+?)\*(?!\*)/g, '$1$2'); }
  function rico(t, cor) {
    return esc(t).replace(/\*\*([\s\S]+?)\*\*/g, '<strong style="font-weight:800;' + (cor ? 'color:' + cor + ';' : '') + '">$1</strong>')
      .replace(/(^|[^*\w])\*(?=\S)([^*\n]+?)\*(?!\*)/g, '$1<em style="font-style:italic;">$2</em>');
  }
  function dataBR(v) {
    var d = String(v || '').split('-');
    var M = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    return d.length === 3 ? Number(d[2]) + ' de ' + M[Number(d[1]) - 1] + ' de ' + d[0] : limpar(v);
  }

  /* ---------- Roteiro → lista de slides ---------- */
  var LISTA = /^\s*(?:[-•*–]|\d+[.)])\s+/;
  var INDICADOR = /^(.{1,22}?)\s*\|\s*(.{1,80})$/;
  function ler(roteiro) {
    var linhas = String(roteiro || '').replace(/\r\n?/g, '\n').split('\n');
    var slides = [], atual = null, soltas = 0;
    linhas.forEach(function (l) {
      var t = l.trim();
      var m;
      if ((m = /^##\s+(.+)$/.exec(t))) { atual = { tipo: 'conteudo', titulo: m[1].trim(), linhas: [] }; slides.push(atual); return; }
      if ((m = /^#\s+(.+)$/.exec(t))) { atual = null; slides.push({ tipo: 'divisoria', titulo: m[1].trim() }); return; }
      if (!atual) { if (t) soltas++; return; }
      atual.linhas.push(l);
    });
    slides.forEach(function (s) {
      if (s.tipo !== 'conteudo') return;
      var cheias = s.linhas.map(function (l) { return l.trim(); }).filter(Boolean);
      if (!cheias.length) { s.tipo = 'titulo'; return; }
      var ind = cheias.map(function (l) { return INDICADOR.exec(l); });
      if (cheias.length >= 2 && cheias.length <= 6 && ind.every(Boolean)) {
        s.tipo = 'indicadores'; s.itens = ind.map(function (x) { return { valor: x[1].trim(), rotulo: x[2].trim() }; }); return;
      }
      if (/^>/.test(cheias[0])) {
        s.tipo = 'citacao';
        s.frase = cheias.filter(function (l) { return /^>/.test(l); }).map(function (l) { return l.replace(/^>\s*/, ''); }).join(' ');
        var a = cheias.filter(function (l) { return /^(—|–|--)\s*/.test(l); })[0];
        s.autor = a ? a.replace(/^(—|–|--)\s*/, '') : '';
        return;
      }
      var itens = cheias.filter(function (l) { return LISTA.test(l); });
      if (itens.length) {
        s.tipo = 'lista';
        s.itens = itens.map(function (l) { return l.replace(LISTA, ''); });
        s.intro = cheias.filter(function (l) { return !LISTA.test(l); }).join(' ');
        return;
      }
      s.tipo = 'texto';
      s.paragrafos = s.linhas.join('\n').split(/\n\s*\n/).map(function (p) { return limpar(p.replace(/\n/g, ' ')); }).filter(Boolean);
    });
    return { slides: slides, soltas: soltas };
  }

  /* ---------- Decisão ---------- */
  function decidir(formato, marca, tendencias, dados) {
    var porque = [];
    var ka = !/^Institucional/i.test(dados.visual || '');
    var r = ler(dados.roteiro);
    var lista = [{ tipo: 'capa' }].concat(r.slides);
    if (limpar(dados.encerramento) || lista.length > 1) lista.push({ tipo: 'encerramento' });
    var sec = 0;
    lista.forEach(function (s, i) { s.n = i + 1; if (s.tipo === 'divisoria') s.secao = ++sec; });
    var conta = {};
    lista.forEach(function (s) { conta[s.tipo] = (conta[s.tipo] || 0) + 1; });
    var nomes = { capa: 'capa', divisoria: 'divisória', texto: 'texto', lista: 'lista', indicadores: 'indicadores', citacao: 'citação', titulo: 'só título', encerramento: 'encerramento' };
    porque.push(lista.length + ' slides: ' + Object.keys(conta).map(function (k) { return conta[k] + ' de ' + nomes[k]; }).join(', ') + '.');
    porque.push(ka ? 'Visual Humano por natureza → Key Art 2027 na capa, nas divisórias e no encerramento; slides de conteúdo claros.' : 'Visual institucional → verde da marca, sem mosaico.');
    if (r.soltas) porque.push(r.soltas + (r.soltas > 1 ? ' linhas antes do primeiro título ficaram de fora' : ' linha antes do primeiro título ficou de fora') + ': comece cada slide com ## Título.');
    var marcaLogo = /Grupo/i.test(dados.marca || '') ? 'interno' : 'externo';
    var logo = marca.logos[marcaLogo];
    return {
      apresentacao: true, ka: ka, slides: lista, logo: logo, logoNome: logo.nome,
      variante: 'slides', varianteNome: 'APRESENTAÇÃO',
      caracteres: puro(dados.roteiro || '').length,
      publico: { nome: dados.marca || 'Unimed Uberlândia', logo: logo },
      porque: porque,
      chips: ['Apresentação', lista.length + ' slides', ka ? 'Humano por natureza' : 'Institucional', '1920 × 1080']
    };
  }

  /* ---------- Peças de desenho ---------- */
  function paleta(tendencias, marca, ka) {
    var P = Object.assign({ petroleo: '#00433f', verdeEscuro: '#005941', institucional: '#00995d', citrico: '#d3d92b', agua: '#199975', amarelo: '#f9b000', laranja: '#f47920', azul: '#7dcbdb', rosa: '#f4aab8', papel: '#e9dfd0' }, ((tendencias && tendencias.keyArt) || {}).paleta || {});
    var c = marca.cores;
    return ka
      ? { P: P, escuro: P.petroleo, claro: '#f6f3ee', tinta: P.petroleo, destaque: P.citrico, acento: P.institucional, corpo: '#2c2a27', suave: '#5f5a53', borda: '#e3ddd4', cartao: '#ffffff' }
      : { P: P, escuro: c.verdeEscuro, claro: '#f7f5f1', tinta: c.verdeEscuro, destaque: c.citrico, acento: c.institucional, corpo: c.texto, suave: c.textoSuave, borda: c.borda, cartao: '#ffffff' };
  }
  function mosaico(w, h, T, P, semente) {
    var KA = raiz.UnimedKeyArt;
    var cols = Math.ceil(w / T), rows = Math.ceil(h / T);
    var svg = KA.mosaicoSvg(cols * T, rows * T, T, cols, rows, P, KA.sorteio(KA.semente(semente)))
      .replace(/<svg /g, '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/ style="[^"]*"/, '');
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  var BOX = function (r) { return r + 'px ' + r + 'px 0 ' + r + 'px'; };
  function caixa(x, y, w, h, cor, raio, extra) {
    return '<div data-x="caixa" style="position:absolute;left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;background:' + cor + ';' + (raio ? 'border-radius:' + BOX(raio) + ';' : '') + (extra || '') + '"></div>';
  }
  function texto(tag, x, y, w, estilo, conteudo, h) {
    return '<' + tag + ' data-x="texto" style="position:absolute;left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;' + (h ? 'height:' + h + 'px;' : '') + 'margin:0;' + estilo + '">' + conteudo + '</' + tag + '>';
  }
  /* Título que cabe: reduz a fonte pelo comprimento. */
  function tamTitulo(t, base, w) {
    var n = puro(t).length, porLinha = w / (base * 0.52);
    var linhas = Math.ceil(n / porLinha);
    if (linhas <= 2) return base;
    return Math.max(Math.round(base * 0.62), Math.round(base * Math.sqrt(2 / linhas)));
  }

  /* ---------- Slides ---------- */
  function slide(s, ctx) {
    var C = ctx.C, d = ctx.dados, h = [], fundo = C.claro, escuro = false;
    var titulo = function (t, x, y, w, cor, base) {
      var px = tamTitulo(t, base || 84, w);
      return texto('h2', x, y, w, 'font-size:' + px + 'px;line-height:1.02;font-weight:900;letter-spacing:' + (-px * 0.03).toFixed(1) + 'px;color:' + (cor || C.tinta) + ';', rico(t, C.acento));
    };
    var rodape = function (cor) {
      return texto('p', MX, H - 74, 1200, 'font-size:20px;line-height:1;font-weight:700;letter-spacing:1px;color:' + cor + ';', esc(limpar(d.cabecalho) || ctx.plano.logoNome)) +
        texto('p', W - MX - 200, H - 74, 200, 'font-size:20px;line-height:1;font-weight:700;text-align:right;color:' + cor + ';', String(s.n));
    };
    var logoImg = function (x, y, alt, claro) {
      var L = ctx.plano.logo, src = claro ? L.claro : (L.escuro || L.claro);
      return '<img data-x="img" src="' + esc(url(ctx.base, src)) + '" alt="' + esc(L.nome) + '" style="position:absolute;left:' + x + 'px;top:' + y + 'px;height:' + alt + 'px;width:' + Math.round(alt * L.proporcao) + 'px;">';
    };

    if (s.tipo === 'capa' || s.tipo === 'encerramento' || s.tipo === 'divisoria' || s.tipo === 'citacao') { fundo = C.escuro; escuro = true; }

    if (s.tipo === 'capa') {
      if (ctx.ka) {
        var T = 180, mx = 1080;
        h.push('<img data-x="img" alt="" src="' + mosaico(W - mx, H, T, C.P, (d.titulo || '') + 'capa') + '" style="position:absolute;left:' + mx + 'px;top:0;width:' + (Math.ceil((W - mx) / T) * T) + 'px;height:' + (Math.ceil(H / T) * T) + 'px;">');
        h.push(caixa(mx - 1, 0, 2, H, C.escuro));
      } else {
        h.push(caixa(1240, 140, 560, 800, C.acento, 120));
        h.push(caixa(1500, 760, 300, 180, C.destaque, 60));
      }
      h.push(logoImg(MX, 104, 88, false));
      var tw = ctx.ka ? 880 : 1040;
      var tp = tamTitulo(d.titulo, 112, tw);
      var tt = ctx.ka ? raiz.UnimedKeyArt.tituloMisto(d.titulo || '', { misto: true, destaque: C.destaque }, ctx.slab, '<span style="display:inline-block;width:.17em;height:.17em;margin-left:.04em;background:' + C.P.laranja + ';"></span>') : rico(d.titulo || '', C.destaque);
      h.push(texto('h1', MX, 360, tw, 'font-size:' + tp + 'px;line-height:.95;font-weight:900;letter-spacing:' + (-tp * 0.035).toFixed(1) + 'px;color:#ffffff;' + (ctx.ka ? 'text-transform:uppercase;' : ''), tt));
      if (limpar(d.subtitulo)) h.push(texto('p', MX, 760, tw, 'font-size:38px;line-height:1.3;font-weight:400;color:rgba(255,255,255,.88);', rico(limpar(d.subtitulo))));
      var meta = [limpar(d.cabecalho), d.data ? dataBR(d.data) : ''].filter(Boolean).join('   /   ');
      if (meta) h.push(texto('p', MX, H - 110, tw, 'font-size:24px;line-height:1;font-weight:700;letter-spacing:1.5px;color:' + C.destaque + ';', esc(meta)));
    }

    if (s.tipo === 'divisoria') {
      var num = (s.secao < 10 ? '0' : '') + s.secao;
      if (ctx.ka) {
        var T2 = 120;
        h.push('<img data-x="img" alt="" src="' + mosaico(T2 * 2, H, T2, C.P, s.titulo) + '" style="position:absolute;left:' + (W - T2 * 2) + 'px;top:0;width:' + (T2 * 2) + 'px;height:' + (Math.ceil(H / T2) * T2) + 'px;">');
      } else h.push(caixa(W - 360, 0, 360, H, C.acento));
      h.push(texto('p', MX, 300, 600, 'font-size:220px;line-height:1;font-weight:900;letter-spacing:-8px;color:' + C.destaque + ';', num));
      h.push(titulo(s.titulo, MX, 560, 1300, '#ffffff', 112));
    }

    if (s.tipo === 'encerramento') {
      if (ctx.ka) {
        var T3 = 120;
        h.push('<img data-x="img" alt="" src="' + mosaico(W, T3, T3, C.P, 'fim' + (d.titulo || '')) + '" style="position:absolute;left:0;top:' + (H - T3) + 'px;width:' + (Math.ceil(W / T3) * T3) + 'px;height:' + T3 + 'px;">');
      }
      var fim = limpar(d.encerramento) || 'Obrigado';
      h.push(texto('h2', MX, 330, 1500, 'font-size:150px;line-height:1;font-weight:900;letter-spacing:-5px;color:#ffffff;', esc(fim) + (ctx.ka ? '<span style="display:inline-block;width:.17em;height:.17em;margin-left:.05em;background:' + C.P.laranja + ';"></span>' : '')));
      if (limpar(d.contato)) h.push(texto('p', MX, 530, 1400, 'font-size:34px;line-height:1.4;font-weight:400;color:rgba(255,255,255,.88);', rico(limpar(d.contato))));
      h.push(logoImg(MX, ctx.ka ? H - T3 - 160 : H - 200, 80, false));
    }

    if (s.tipo === 'citacao') {
      h.push(texto('p', MX - 8, 150, 300, 'font-family:' + ctx.slab + ';font-size:260px;line-height:1;font-weight:700;color:' + C.destaque + ';', '“'));
      var qpx = puro(s.frase).length > 160 ? 56 : 72;
      h.push(texto('p', MX, 390, 1500, 'font-size:' + qpx + 'px;line-height:1.15;font-weight:800;letter-spacing:-1.5px;color:#ffffff;', rico(s.frase, C.destaque)));
      if (s.autor) h.push(texto('p', MX, 860, 1500, 'font-size:30px;line-height:1.2;font-weight:700;color:' + C.destaque + ';', esc(s.autor)));
      if (s.titulo) h.push(texto('p', MX, 110, 1200, 'font-size:24px;line-height:1;font-weight:700;letter-spacing:1.5px;color:rgba(255,255,255,.7);', esc(puro(s.titulo))));
    }

    if (s.tipo === 'titulo') {
      h.push(caixa(MX, 470, 120, 14, C.destaque));
      h.push(titulo(s.titulo, MX, 520, 1500, C.tinta, 120));
    }

    if (s.tipo === 'texto') {
      h.push(titulo(s.titulo, MX, 120, 1300));
      var total = s.paragrafos.join(' ').length;
      var fs = total > 900 ? 26 : total > 550 ? 30 : 36;
      var duas = total > 700 && s.paragrafos.length > 1;
      if (duas) {
        var meio = Math.ceil(s.paragrafos.length / 2);
        [s.paragrafos.slice(0, meio), s.paragrafos.slice(meio)].forEach(function (grupo, k) {
          h.push(texto('div', MX + k * 840, 360, 780, 'font-size:' + fs + 'px;line-height:1.5;font-weight:400;color:' + C.corpo + ';', grupo.map(function (p) { return '<p style="margin:0 0 ' + Math.round(fs * 0.8) + 'px;">' + rico(p, C.tinta) + '</p>'; }).join('')));
        });
      } else {
        h.push(texto('div', MX, 360, 1180, 'font-size:' + fs + 'px;line-height:1.5;font-weight:400;color:' + C.corpo + ';', s.paragrafos.map(function (p) { return '<p style="margin:0 0 ' + Math.round(fs * 0.8) + 'px;">' + rico(p, C.tinta) + '</p>'; }).join('')));
        h.push(caixa(1480, 360, 312, 312, ctx.ka ? C.P.citrico : C.destaque, 72));
        h.push(caixa(1600, 560, 192, 192, C.acento, 48));
      }
    }

    if (s.tipo === 'lista') {
      h.push(titulo(s.titulo, MX, 120, 1400));
      var y0 = 340;
      if (s.intro) { h.push(texto('p', MX, y0, 1400, 'font-size:32px;line-height:1.45;color:' + C.suave + ';', rico(s.intro, C.tinta))); y0 += 120; }
      var cols = s.itens.length >= 6 ? 2 : 1, porCol = Math.ceil(s.itens.length / cols);
      var colW = cols === 2 ? 780 : 1400, passo = Math.min(110, Math.floor((H - 150 - y0) / porCol));
      var ifs = passo < 80 ? 28 : 34;
      s.itens.forEach(function (it, i) {
        var c2 = Math.floor(i / porCol), r2 = i % porCol;
        var x = MX + c2 * 860, y = y0 + r2 * passo;
        h.push(caixa(x, y + Math.round(ifs * 0.3), 22, 22, i % 2 ? C.acento : (ctx.ka ? C.P.laranja : C.destaque), 6));
        h.push(texto('p', x + 50, y, colW - 50, 'font-size:' + ifs + 'px;line-height:1.3;font-weight:600;color:' + C.corpo + ';', rico(it, C.tinta)));
      });
    }

    if (s.tipo === 'indicadores') {
      h.push(titulo(s.titulo, MX, 120, 1400));
      var n = s.itens.length, linhas = n > 4 ? 2 : 1, porLinha = Math.ceil(n / linhas);
      var gap = 32, cw = Math.floor((W - 2 * MX - gap * (porLinha - 1)) / porLinha);
      var ch = linhas === 2 ? 270 : 400, yi = linhas === 2 ? 360 : 420;
      s.itens.forEach(function (it, i) {
        var r3 = Math.floor(i / porLinha), c3 = i % porLinha;
        var x = MX + c3 * (cw + gap), y = yi + r3 * (ch + gap);
        var vfs = Math.min(linhas === 2 ? 96 : 128, Math.floor((cw - 88) / Math.max(3, it.valor.length) * 1.7));
        h.push(caixa(x + 10, y + 10, cw, ch, ctx.ka ? C.P.petroleo : C.borda, 40));
        h.push(caixa(x, y, cw, ch, C.cartao, 40, 'border:3px solid ' + (ctx.ka ? C.P.petroleo : C.borda) + ';box-sizing:border-box;'));
        h.push(texto('p', x + 44, y + 44, cw - 80, 'font-size:' + vfs + 'px;line-height:1;font-weight:900;letter-spacing:' + (-vfs * 0.03).toFixed(1) + 'px;color:' + (i % 2 ? C.tinta : C.acento) + ';white-space:nowrap;', esc(it.valor)));
        h.push(texto('p', x + 44, y + ch - 44 - 70, cw - 80, 'font-size:28px;line-height:1.2;font-weight:700;color:' + C.corpo + ';', rico(it.rotulo, C.tinta), 70));
      });
    }

    if (!escuro) h.push(rodape(C.suave));
    if (!escuro && ctx.ka) h.push(caixa(W - MX - 60, 88, 60, 60, C.P.laranja, 0));
    var nota = s.tipo === 'capa' ? 'Capa' : s.tipo === 'encerramento' ? 'Encerramento' : (s.titulo ? puro(s.titulo) : '');
    return '<section data-x="pagina" data-notas="' + esc('Slide ' + s.n + (nota ? ' · ' + nota : '') + (ctx.codigo ? ' · peça ' + ctx.codigo : '')) + '" style="position:relative;width:' + W + 'px;height:' + H + 'px;overflow:hidden;background:' + fundo + ';margin:0 0 40px;">' + h.join('') + '</section>';
  }

  function fontes(marca, base) {
    var a = (marca.tipografia && marca.tipografia.arquivos) || [];
    return a.map(function (x) { return '@font-face{font-family:"' + x.familia + '";src:url(' + url(base, x.arquivo) + ') format("woff2");font-weight:' + x.peso + ';font-style:' + (x.estilo || 'normal') + ';}'; }).join('');
  }

  function render(plano, dados, marca, opcoes) {
    opcoes = opcoes || {};
    var ctx = { plano: plano, dados: dados, base: opcoes.baseUrl || '', ka: plano.ka, C: paleta(raiz.UnimedTendencias, marca, plano.ka), slab: marca.tipografia.familiaSlab || "'Unimed Slab', Georgia, serif", codigo: opcoes.codigo || '' };
    var corpo = plano.slides.map(function (s) { return slide(s, ctx); }).join('');
    return '<!doctype html>\n<!-- Apresentação ' + esc(opcoes.codigo || '') + ' · Estúdio de Peças Unimed Uberlândia -->\n<html lang="pt-BR"><head><meta charset="utf-8"><title>' + esc(puro(dados.titulo)) + '</title><style>' + fontes(marca, ctx.base) +
      'html,body{margin:0;background:#d9d4cc;}body{font-family:' + marca.tipografia.familia + ';-webkit-font-smoothing:antialiased;}section[data-x="pagina"]:last-child{margin-bottom:0;}</style></head><body>' +
      '<div data-x="peca" style="width:' + W + 'px;">' + corpo + '</div>' +
      '<script>try{parent.postMessage({tipo:"unimed-paginado"},"*");}catch(e){}<\/script></body></html>';
  }

  raiz.UnimedModelos = raiz.UnimedModelos || {};
  raiz.UnimedModelos.apresentacao = { render: render, decidir: decidir, ler: ler };
})(window);
