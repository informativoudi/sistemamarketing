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
  var RE_BOX = /^>>(?:\(([a-z0-9-]+)\))?[ \t]*/i;
  function puro(t) {
    return String(t || '').replace(RE_BOX, '').replace(/==\([a-z0-9-]+\)([\s\S]+?)==/gi, '$1').replace(/==([\s\S]+?)==/g, '$1').replace(/\^\^\([a-z0-9-]+\)([\s\S]+?)\^\^/gi, '$1')
      .replace(/\*\*([\s\S]+?)\*\*/g, '$1').replace(/(^|[^*\w])\*(?=\S)([^*\n]+?)\*(?!\*)/g, '$1$2');
  }
  /* Cores do realce e do box (as mesmas da barra de formatação); definidas em render(). */
  var REALCES = {};
  function corRealce(id) { return REALCES[id] || REALCES.verde || REALCES[Object.keys(REALCES)[0]] || { fundo: '#cde3bb', texto: '#00433f' }; }
  function rico(t, cor) {
    return esc(String(t || '').replace(RE_BOX, '')).replace(/==\(([a-z0-9-]+)\)([\s\S]+?)==|==([\s\S]+?)==/gi, function (m, id, a, b) {
      var r = corRealce(id || '');
      return '<span style="background:' + r.fundo + ';color:' + r.texto + ';border-radius:999px;padding:0 .28em;-webkit-box-decoration-break:clone;box-decoration-break:clone;">' + (a || b) + '</span>';
    }).replace(/\^\^\(([a-z0-9-]+)\)([\s\S]+?)\^\^/gi, function (m, id, x) { var ct = raiz.UnimedMotor.corDaPaleta(id); return ct ? '<span style="color:' + (ct.id === 'branco' ? '#ffffff' : ct.fundo) + ';">' + x + '</span>' : x; })
      .replace(/\*\*([\s\S]+?)\*\*/g, '<strong style="font-weight:800;' + (cor ? 'color:' + cor + ';' : '') + '">$1</strong>')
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
  var NUMERO = /^((?:R\$\s?)?[+\-]?\d[\d.,]*\d\s?(?:%|mil|mi|bi|x)?|(?:R\$\s?)?[+\-]?\d\s?(?:%|mil|mi|bi|x)?)\s+(.{3,70})$/i;
  /* Texto sem marcações (colado ou vindo do Word): linha curta sozinha vira título de slide.
     Nada do texto muda; só ganha os marcadores "##" onde já havia um título. */
  function estruturar(roteiro) {
    var t = String(roteiro || '').replace(/\r\n?/g, '\n');
    if (/^\s*#{1,2}\s+\S/m.test(t)) return t;
    var partes = t.split(/\n[ \t]*\n/).map(function (p) { return p.trim(); }).filter(Boolean);
    function curta(l) { var pu = puro(l); return !RE_BOX.test(l) && pu.length <= 80 && !/[.!?;,:…]$/.test(pu) && !LISTA.test(l) && !NUMERO.test(pu) && !INDICADOR.test(l); }
    // "Título" + linhas de tópicos/números no mesmo parágrafo: a 1ª linha é o título do slide.
    partes = partes.reduce(function (acc, p) {
      var ls = p.split('\n');
      if (ls.length > 1 && curta(ls[0]) && ls.slice(1).every(function (l) { return LISTA.test(l) || NUMERO.test(puro(l)) || INDICADOR.test(l); })) acc.push(ls[0], ls.slice(1).join('\n'));
      else acc.push(p);
      return acc;
    }, []);
    var eTit = partes.map(function (p, i) { return p.indexOf('\n') < 0 && curta(p) && i < partes.length - 1; });
    return partes.map(function (p, i) {
      if (!eTit[i]) return p;
      // Título seguido de outro título: vira divisória de seção.
      return (eTit[i + 1] ? '# ' : '## ') + p;
    }).join('\n\n');
  }
  function ler(roteiro) {
    var linhas = estruturar(roteiro).split('\n');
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
      var ind = cheias.map(function (l) { return INDICADOR.exec(l) || NUMERO.exec(puro(l.replace(LISTA, ''))); });
      if (cheias.length >= 2 && cheias.length <= 6 && ind.every(Boolean)) {
        s.tipo = 'indicadores'; s.itens = ind.map(function (x) { return { valor: x[1].trim(), rotulo: x[2].trim() }; }); return;
      }
      if (/^>(?!>)/.test(cheias[0])) {
        s.tipo = 'citacao';
        s.frase = cheias.filter(function (l) { return /^>(?!>)/.test(l); }).map(function (l) { return l.replace(/^>\s*/, ''); }).join(' ');
        var a = cheias.filter(function (l) { return /^(—|–|--)\s*/.test(l); })[0];
        s.autor = a ? a.replace(/^(—|–|--)\s*/, '') : '';
        return;
      }
      var itens = cheias.filter(function (l) { return LISTA.test(l); });
      if (itens.length) {
        s.tipo = 'lista';
        s.numerada = itens.every(function (l) { return /^\s*\d+[.)]\s+/.test(l); });
        s.itens = itens.map(function (l) { return l.replace(LISTA, ''); });
        s.intro = cheias.filter(function (l) { return !LISTA.test(l); }).join(' ');
        return;
      }
      s.tipo = 'texto';
      s.paragrafos = s.linhas.join('\n').split(/\n\s*\n/).map(function (p) { return limpar(p.replace(/\n/g, ' ')); }).filter(Boolean);
    });
    // Slides com texto demais viram dois ou mais, com o mesmo título (o texto não é cortado nem resumido).
    var final = [];
    slides.forEach(function (s) {
      if (s.tipo === 'texto') {
        var grupos = [[]], tam = 0;
        s.paragrafos.forEach(function (p) {
          var n = puro(p).length;
          if (tam && tam + n > 620) { grupos.push([]); tam = 0; }
          grupos[grupos.length - 1].push(p); tam += n;
        });
        grupos.forEach(function (g, i) { final.push(Object.assign({}, s, { paragrafos: g, parte: grupos.length > 1 ? i + 1 : 0, partes: grupos.length })); });
        return;
      }
      if (s.tipo === 'lista' && s.itens.length > 8) {
        for (var i = 0; i < s.itens.length; i += 8) final.push(Object.assign({}, s, { itens: s.itens.slice(i, i + 8), intro: i ? '' : s.intro, numerada: s.numerada, inicio: i }));
        return;
      }
      final.push(s);
    });
    return { slides: final, soltas: soltas };
  }

  /* ---------- Decisão ---------- */
  function decidir(formato, marca, tendencias, dados) {
    var porque = [];
    var ka = !/^Institucional/i.test(dados.visual || '');
    var r = ler(dados.roteiro);
    // O título da apresentação repetido na 1ª linha do roteiro já está na capa.
    var norm = function (x) { return puro(x).toLowerCase().replace(/\s+/g, ' ').trim(); };
    if (r.slides.length && /^(divisoria|titulo)$/.test(r.slides[0].tipo) && norm(r.slides[0].titulo) === norm(dados.titulo)) r.slides.shift();
    var comIcones = !/sem/i.test(dados.icones || ''), comEspacos = !/sem/i.test(dados.espacos || '');
    var Ic = raiz.UnimedIcones, espacos = 0, premium = { destaque: 0, cartoes: 0, passos: 0 };
    r.slides.forEach(function (s, i) {
      if (s.titulo && comIcones && Ic) s.icone = Ic.escolher(s.titulo, 'documento');
      if (s.tipo === 'texto' && s.paragrafos.length === 1 && puro(s.paragrafos[0]).length <= 170 && !(s.partes > 1)) { s.tipo = 'destaque'; premium.destaque++; return; }
      if (s.tipo === 'lista' && s.numerada && s.itens.length >= 2 && s.itens.length <= 5 && s.itens.every(function (x) { return puro(x).length <= 110; })) { s.tipo = 'passos'; premium.passos++; return; }
      if (s.tipo === 'lista' && s.itens.length >= 2 && s.itens.length <= 6 && puro(s.intro || '').length <= 140 && s.itens.every(function (x) { return puro(x).length <= 100; })) {
        s.tipo = 'cartoes'; premium.cartoes++;
        if (Ic) s.icones = s.itens.map(function (x) { return comIcones ? Ic.escolher(x, 'check') : 'check'; });
        return;
      }
      if (s.tipo === 'texto' && comEspacos && puro(s.paragrafos.join(' ')).length <= 520) { s.comImagem = true; espacos++; }
    });
    var lista = [{ tipo: 'capa' }].concat(r.slides);
    if (limpar(dados.encerramento) || lista.length > 1) lista.push({ tipo: 'encerramento' });
    var sec = 0;
    lista.forEach(function (s, i) { s.n = i + 1; if (s.tipo === 'divisoria') s.secao = ++sec; });
    var conta = {};
    lista.forEach(function (s) { conta[s.tipo] = (conta[s.tipo] || 0) + 1; });
    var nomes = { capa: 'capa', divisoria: 'divisória', texto: 'texto', lista: 'lista', indicadores: 'indicadores', citacao: 'citação', titulo: 'só título', encerramento: 'encerramento', destaque: 'frase em destaque', cartoes: 'cartões com ícone', passos: 'passo a passo' };
    porque.push(lista.length + ' slides: ' + Object.keys(conta).map(function (k) { return conta[k] + ' de ' + nomes[k]; }).join(', ') + '.');
    porque.push(ka ? 'Visual Humano por natureza → Key Art 2027 na capa, nas divisórias e no encerramento; slides de conteúdo claros.' : 'Visual institucional → verde da marca, sem mosaico.');
    if (premium.destaque || premium.cartoes || premium.passos) porque.push('Layout premium: ' + [premium.destaque ? premium.destaque + ' frase(s) curta(s) em destaque, com espaço em volta' : '', premium.cartoes ? premium.cartoes + ' lista(s) curta(s) em cartões com ícone' : '', premium.passos ? premium.passos + ' lista(s) numerada(s) em passo a passo' : ''].filter(Boolean).join('; ') + '. O texto continua o mesmo.');
    if (comIcones) porque.push('Cada título ganhou um ícone pelo assunto (desligue em "Ícones").');
    if (espacos) porque.push(espacos + ' slide(s) de texto curto com espaço reservado para imagem: troque pela foto no PowerPoint.');
    if (r.slides.some(function (x) { return x.partes > 1; })) porque.push('Slides com texto demais foram divididos em dois, com o mesmo título (nada foi cortado).');
    if (r.soltas) porque.push(r.soltas + (r.soltas > 1 ? ' linhas antes do primeiro título ficaram de fora' : ' linha antes do primeiro título ficou de fora') + ': comece cada slide com ## Título.');
    var marcaLogo = /Grupo/i.test(dados.marca || '') ? 'interno' : 'externo';
    var logo = marca.logos[marcaLogo];
    var realces = {};
    ((formato.formatacao && formato.formatacao.realces) || []).forEach(function (x) { realces[x.id] = { fundo: marca.cores[x.cor] || x.cor, texto: marca.cores[x.texto] || x.texto }; });
    return {
      apresentacao: true, ka: ka, realces: realces, slides: lista, logo: logo, logoNome: logo.nome,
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

    /* Formas da Key Art: um recorte do mosaico (escada, faixa ou bloco), como imagem.
       No visual institucional, formas lisas da marca (box com um canto reto). */
    var formas = function (x, y, cols, rows, T, semente, pular) {
      if (!ctx.ka) return '';
      var KA = raiz.UnimedKeyArt;
      var svg = KA.mosaicoSvg(cols * T, rows * T, T, cols, rows, C.P, KA.sorteio(KA.semente(semente + (d.titulo || ''))), pular)
        .replace(/<svg /, '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/ style="[^"]*"/, '');
      return '<img data-x="img" alt="" src="data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '" style="position:absolute;left:' + x + 'px;top:' + y + 'px;width:' + cols * T + 'px;height:' + rows * T + 'px;">';
    };
    /* Texto corrido em fluxo: cada parágrafo é um texto; parágrafo em box (>>) vira painel da marca. */
    var fluxo = function (x, y, w, fs, paragrafos) {
      return '<div style="position:absolute;left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;">' + paragrafos.map(function (pp) {
        var m = RE_BOX.exec(pp);
        if (m) {
          var r = corRealce(m[1] || '');
          return '<div data-x="caixa" style="background:' + r.fundo + ';border-radius:' + BOX(Math.round(fs * 0.9)) + ';padding:' + Math.round(fs * 0.75) + 'px ' + Math.round(fs * 0.95) + 'px;margin:0 0 ' + Math.round(fs * 0.9) + 'px;">' +
            '<p data-x="texto" style="margin:0;font-size:' + fs + 'px;line-height:1.45;font-weight:600;color:' + r.texto + ';">' + rico(pp, r.texto) + '</p></div>';
        }
        return '<p data-x="texto" style="margin:0 0 ' + Math.round(fs * 0.8) + 'px;font-size:' + fs + 'px;line-height:1.5;font-weight:400;color:' + C.corpo + ';">' + rico(pp, C.tinta) + '</p>';
      }).join('') + '</div>';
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
      h.push(titulo(s.titulo, MX, 520, ctx.ka ? 1180 : 1500, C.tinta, 120));
      h.push(formas(W - 3 * 180, 0, 3, 3, 180, 'tit' + s.n, function (c, r) { return c < 2 - r; }));
    }

    var icone = function (nome, x, y, tam, cor) {
      var Ic = raiz.UnimedIcones; if (!Ic || !nome) return '';
      return '<img data-x="img" alt="" src="' + Ic.dataUrl(nome, cor || C.tinta) + '" style="position:absolute;left:' + x + 'px;top:' + y + 'px;width:' + tam + 'px;height:' + tam + 'px;">';
    };
    var espaco = function (x, y, w, hh) {
      return '<div data-x="caixa" style="position:absolute;left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + hh + 'px;box-sizing:border-box;border:3px dashed ' + (ctx.ka ? '#8fd9b8' : C.borda) + ';border-radius:' + BOX(48) + ';background:#eef6f1;"></div>' +
        icone('imagem', x + w / 2 - 36, y + hh / 2 - 70, 72, C.acento) +
        texto('p', x + 40, y + hh / 2 + 20, w - 80, 'font-size:26px;line-height:1.25;font-weight:700;text-align:center;color:' + C.tinta + ';', 'Espaço para imagem') +
        texto('p', x + 40, y + hh / 2 + 60, w - 80, 'font-size:20px;line-height:1.3;text-align:center;color:' + C.suave + ';', 'Troque pela foto ou ilustração no PowerPoint');
    };

    if (s.tipo === 'destaque') {
      // Frase curta com muito respiro: tipografia grande, ícone no box da marca e formas suaves.
      if (s.icone) { h.push(caixa(MX, 150, 110, 110, ctx.ka ? C.P.citrico : C.destaque, 32)); h.push(icone(s.icone, MX + 27, 177, 56, C.tinta)); }
      h.push(texto('p', MX, 310, 1000, 'font-size:26px;line-height:1.2;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:' + C.acento + ';', esc(puro(s.titulo))));
      var tp = puro(s.paragrafos[0]).length > 110 ? 64 : 80;
      h.push(texto('p', MX, 370, 1240, 'font-family:' + ctx.slab + ';font-size:' + tp + 'px;line-height:1.12;font-weight:700;letter-spacing:-1px;color:' + C.tinta + ';', rico(s.paragrafos[0], C.acento)));
      if (ctx.ka) {
        h.push(formas(W - 3 * 150, 0, 3, 2, 150, 'dest' + s.n, function (c, r) { return r === 1 && c === 0; }));
        h.push(formas(W - 150, 450, 1, 2, 150, 'dest2' + s.n));
      } else {
        h.push(caixa(1520, 0, 400, 400, '#eef3ef', 0, 'border-radius:0 0 0 200px;'));
        h.push(caixa(1640, 760, 280, 320, C.destaque, 0, 'border-radius:140px 0 0 0;opacity:.9;'));
      }
    }

    if (s.tipo === 'cartoes') {
      h.push(titulo(s.titulo, MX, 120, 1300));
      if (s.icone) h.push(icone(s.icone, W - MX - 72, 128, 72, C.acento));
      var ty = 330;
      if (s.intro) { h.push(texto('p', MX, ty, 1500, 'font-size:30px;line-height:1.4;color:' + C.suave + ';', rico(s.intro, C.tinta))); ty += 100; }
      var nc = s.itens.length <= 3 ? s.itens.length : (s.itens.length === 4 ? 2 : 3), nl = Math.ceil(s.itens.length / nc);
      var gp = 32, cw2 = Math.floor((W - 2 * MX - gp * (nc - 1)) / nc), chh = Math.min(nl === 1 ? 460 : 280, Math.floor((H - 140 - ty - gp * (nl - 1)) / nl));
      s.itens.forEach(function (it, i) {
        var cx = MX + (i % nc) * (cw2 + gp), cy = ty + Math.floor(i / nc) * (chh + gp);
        h.push(caixa(cx, cy, cw2, chh, C.cartao, 40, 'border:3px solid ' + (ctx.ka ? '#c4ebd9' : C.borda) + ';box-sizing:border-box;'));
        var tintas = ctx.ka ? [C.P.citrico, '#bfe6ef', '#ffd98a', '#c4ebd9', '#f9c9d1', '#e9dfd0'] : ['#eef3ef'];
        h.push(caixa(cx + 40, cy + 40, 76, 76, tintas[i % tintas.length], 22));
        h.push(icone((s.icones || [])[i] || 'check', cx + 58, cy + 58, 40, C.acento));
        var fsz = puro(it).length > 70 ? 28 : 32;
        h.push(texto('p', cx + 40, cy + 146, cw2 - 80, 'font-size:' + fsz + 'px;line-height:1.3;font-weight:600;color:' + C.corpo + ';', rico(it, C.tinta)));
      });
    }

    if (s.tipo === 'passos') {
      h.push(titulo(s.titulo, MX, 120, 1400));
      h.push(formas(W - 4 * 110, 0, 4, 1, 110, 'pas' + s.n, function (c) { return c === 0; }));
      var np = s.itens.length, larg = W - 2 * MX, pw = larg / np, ly = 470;
      h.push(caixa(MX + pw / 2, ly + 43, larg - pw, 6, ctx.ka ? '#c4ebd9' : C.borda, 0));
      s.itens.forEach(function (it, i) {
        var px = MX + i * pw;
        h.push('<div data-x="caixa" style="position:absolute;left:' + (px + pw / 2 - 46) + 'px;top:' + ly + 'px;width:92px;height:92px;border-radius:50%;background:' + (i === np - 1 ? (ctx.ka ? C.P.citrico : C.destaque) : C.acento) + ';"></div>');
        h.push(texto('p', px + pw / 2 - 46, ly + 18, 92, 'font-size:44px;line-height:56px;font-weight:900;text-align:center;color:' + (i === np - 1 ? C.tinta : '#ffffff') + ';', String((s.inicio || 0) + i + 1)));
        h.push(texto('p', px + 24, ly + 140, pw - 48, 'font-size:30px;line-height:1.3;font-weight:600;text-align:center;color:' + C.corpo + ';', rico(it, C.tinta)));
      });
    }

    if (s.tipo === 'texto' && s.comImagem) {
      // Texto curto + espaço de imagem sangrando à direita (espaço negativo do lado do texto).
      h.push(titulo(s.titulo, MX, 150, 900));
      if (s.icone) h.push(icone(s.icone, MX, 92, 44, C.acento));
      h.push(fluxo(MX, 400, 860, 34, s.paragrafos));
      h.push(espaco(1100, 0, W - 1100, H));
      h.push(formas(1100, H - 240, 2, 2, 120, 'img' + s.n, function (c, r) { return c === 1 && r === 0; }));
    } else if (s.tipo === 'texto') {
      if (s.icone) h.push(icone(s.icone, W - MX - 64, 132, 64, C.acento));
      h.push(titulo(s.titulo, MX, 120, 1300));
      var total = s.paragrafos.join(' ').length;
      var fs = total > 900 ? 28 : total > 550 ? 34 : 40;
      var duas = total > 700 && s.paragrafos.length > 1;
      if (duas) {
        var meio = Math.ceil(s.paragrafos.length / 2);
        [s.paragrafos.slice(0, meio), s.paragrafos.slice(meio)].forEach(function (grupo, k) {
          h.push(fluxo(MX + k * 840, 360, 780, fs, grupo));
        });
      } else {
        h.push(fluxo(MX, 360, 1180, fs, s.paragrafos));
        if (ctx.ka) h.push(formas(W - 2 * 170, 240, 2, 3, 170, 'txt' + s.n, function (c, r) { return c === 0 && r !== 1; }));
        else { h.push(caixa(1480, 360, 312, 312, C.destaque, 72)); h.push(caixa(1600, 560, 192, 192, C.acento, 48)); }
      }
    }

    if (s.tipo === 'lista') {
      h.push(titulo(s.titulo, MX, 120, 1400));
      if (s.icone) h.push(icone(s.icone, W - MX - 64 - (ctx.ka ? 60 : 0), 132, 64, C.acento));
      var y0 = 340;
      if (s.intro) { h.push(texto('p', MX, y0, 1400, 'font-size:32px;line-height:1.45;color:' + C.suave + ';', rico(s.intro, C.tinta))); y0 += 120; }
      var cols = s.itens.length >= 6 ? 2 : 1, porCol = Math.ceil(s.itens.length / cols);
      if (ctx.ka) h.push(formas(W - 96, 0, 1, Math.ceil(H / 96), 96, 'lst' + s.n));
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
      h.push(formas(W - 2 * 110, 0, 2, 2, 110, 'ind' + s.n, function (c, r) { return c === 0 && r === 1; }));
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
    if (!escuro && ctx.ka && !s.icone && !s.comImagem && /^(cartoes)$/.test(s.tipo)) h.push(caixa(W - MX - 60, 88, 60, 60, C.P.laranja, 0));
    var nota = s.tipo === 'capa' ? 'Capa' : s.tipo === 'encerramento' ? 'Encerramento' : (s.titulo ? puro(s.titulo) : '');
    return '<section data-x="pagina" data-notas="' + esc('Slide ' + s.n + (nota ? ' · ' + nota : '') + (ctx.codigo ? ' · peça ' + ctx.codigo : '')) + '" style="position:relative;width:' + W + 'px;height:' + H + 'px;overflow:hidden;background:' + fundo + ';margin:0 0 40px;">' + h.join('') + '</section>';
  }

  function fontes(marca, base) {
    var a = (marca.tipografia && marca.tipografia.arquivos) || [];
    return a.map(function (x) { return '@font-face{font-family:"' + x.familia + '";src:url(' + url(base, x.arquivo) + ') format("woff2");font-weight:' + x.peso + ';font-style:' + (x.estilo || 'normal') + ';}'; }).join('');
  }

  function render(plano, dados, marca, opcoes) {
    opcoes = opcoes || {};
    REALCES = plano.realces || {};
    var ctx = { plano: plano, dados: dados, base: opcoes.baseUrl || '', ka: plano.ka, C: paleta(raiz.UnimedTendencias, marca, plano.ka), slab: marca.tipografia.familiaSlab || "'Unimed Slab', Georgia, serif", codigo: opcoes.codigo || '' };
    var corpo = plano.slides.map(function (s) { return slide(s, ctx); }).join('');
    return '<!doctype html>\n<!-- Apresentação ' + esc(opcoes.codigo || '') + ' · Estúdio de Peças Unimed Uberlândia -->\n<html lang="pt-BR"><head><meta charset="utf-8"><title>' + esc(puro(dados.titulo)) + '</title><style>' + fontes(marca, ctx.base) +
      'html,body{margin:0;background:#d9d4cc;}body{font-family:' + marca.tipografia.familia + ';-webkit-font-smoothing:antialiased;}section[data-x="pagina"]:last-child{margin-bottom:0;}</style></head><body>' +
      '<div data-x="peca" style="width:' + W + 'px;">' + corpo + '</div>' +
      '<script>try{parent.postMessage({tipo:"unimed-paginado"},"*");}catch(e){}<\/script></body></html>';
  }

  raiz.UnimedModelos = raiz.UnimedModelos || {};
  raiz.UnimedModelos.apresentacao = { render: render, decidir: decidir, ler: ler, estruturar: estruturar };
})(window);
