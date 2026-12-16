/* ============================================================
   Modelo · Cartilhas e documentos Unimed
   Dois estilos, sempre sem mudar nem interpretar o texto:
   - "Documento interno": padrão "Cartilha Padrão Unimed" (capa, tabela
     de cabeçalho em todas as páginas, seções numeradas). Word pensado
     para abrir igual no Word Online.
   - "Cartilha elaborada": layout premium com aberturas de seção, ícones,
     frases em destaque, listas em cartões e espaços sugeridos para
     imagens e ilustrações (que o Design insere depois).
   Tamanhos A4, A5 e A3. Saídas: PDF, Word, PowerPoint e HTML.
   O visual só reorganiza: as palavras entram exatamente como vieram.
   ============================================================ */
(function (raiz) {
  'use strict';
  var M = raiz.UnimedMotor;
  function Ic() { return raiz.UnimedIcones; }

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function url(base, caminho) {
    if (!caminho) return '';
    if (/^(https?:|data:)/.test(caminho)) return caminho;
    return (base || '').replace(/\/?$/, '/') + caminho.replace(/^\//, '');
  }
  function limpar(v) { return String(v == null ? '' : v).replace(/[ \t]+/g, ' ').trim(); }
  function dataBR(v) { var d = String(v || '').split('-'); return d.length === 3 ? d[2] + '/' + d[1] + '/' + d[0] : (v || '—'); }

  /* Páginas em px (96 px/pol.). k = escala da tipografia e dos espaços em relação ao A4. */
  var TAMANHOS = {
    A4: { w: 794, h: 1123, k: 1, mm: [210, 297], margemMm: 16 },
    A5: { w: 559, h: 794, k: 0.76, mm: [148, 210], margemMm: 12 },
    A3: { w: 1123, h: 1587, k: 1.32, mm: [297, 420], margemMm: 22 }
  };
  function tamanhoDe(dados) {
    var t = String(dados.tamanho || 'A4').toUpperCase().match(/A[345]/);
    return t ? t[0] : 'A4';
  }

  /* ---------- Estrutura: seções numeradas, parágrafos, listas e conceitos ---------- */
  var NUM = /^(\d+(?:\.\d+)*)[.)\-–]?\s+/;
  /* Título de seção: parágrafo de uma linha só, curto, sem ponto final (pode começar com 1., 2.1…).
     Vem antes da regra de lista, para "1. Objetivo" não virar item numerado. */
  function separar(texto, max) {
    var partes = String(texto || '').replace(/\r\n?/g, '\n').split(/\n[ \t]*\n/).map(function (p) { return p.trim(); }).filter(Boolean);
    var blocos = [];
    partes.forEach(function (p, i) {
      var fig = /^\[\[\s*imagem\s+(\d+)\s*\]\]$/i.exec(p);
      if (fig) { blocos.push({ tipo: 'imagem', n: Number(fig[1]) }); return; }
      var umaLinha = p.indexOf('\n') < 0;
      var puro = M.semMarcas(p).trim();
      var curto = puro.length <= max && !/[.!?;,…:]$/.test(puro) && !/^>>/.test(p);
      var pareceItem = /^[-•*]\s/.test(puro);
      if (umaLinha && curto && !pareceItem && (NUM.test(puro) || i < partes.length - 1)) blocos.push({ tipo: 'intertitulo', texto: p });
      else blocos = blocos.concat(M.dividirTexto(p, 0, false));
    });
    return blocos;
  }

  /* Avisos: parágrafos que já começam com "Importante:", "Atenção:", "Dica:"… viram caixa com ícone. */
  var AVISO = /^(?:\*\*)?\s*(importante|aten[cç][aã]o|observa[cç][aã]o|obs\.?|lembre-se|lembrete|dica|nota|aviso)\b(?:\*\*)?\s*[:\-–!]/i;
  function tipoAviso(palavra) {
    var p = Ic().semAcento(palavra);
    if (/dica|lembr/.test(p)) return 'dica';
    if (/import|atenc|aviso/.test(p)) return 'alerta';
    return 'info';
  }

  function decidir(formato, marca, tendencias, dados) {
    var estilo = /elaborad/i.test(dados.estilo || '') ? 'elaborada' : 'interno';
    var tam = tamanhoDe(dados), T = TAMANHOS[tam];
    var comIcones = !/sem/i.test(dados.icones || '');
    var comDestaques = !/sem/i.test(dados.destaques || '');
    var comEspacos = estilo === 'elaborada' && !/sem/i.test(dados.espacos || '');
    var blocos = separar(dados.texto, (formato.arvore && formato.arvore.secaoMaxCaracteres) || 90);
    var n = 0;
    var itens = blocos.map(function (b) {
      if (b.tipo !== 'intertitulo') return b;
      var puro = M.semMarcas(b.texto);
      var m = NUM.exec(puro);
      var numero, titulo;
      if (m) { numero = m[1]; titulo = puro.slice(m[0].length); if (numero.indexOf('.') < 0) n = Number(numero); }
      else { n += 1; numero = String(n); titulo = puro; }
      return { tipo: 'secao', numero: numero, sub: numero.indexOf('.') > 0, titulo: titulo, icone: comIcones ? Ic().escolher(titulo) : null };
    });

    // Imagens do computador no meio do texto: largura do texto, altura pela proporção.
    var MARG = Math.round(60 * T.k), LARG = T.w - 2 * MARG, MAXH = Math.round(460 * T.k);
    var envios = Array.isArray(dados.imagensDoc) ? dados.imagensDoc : [];
    var figuras = [], usadas = {};
    itens = itens.map(function (b) {
      if (b.tipo !== 'imagem') return b;
      if (usadas[b.n]) return null; // a mesma imagem duas vezes no texto: entra só a primeira
      var im = envios[b.n - 1];
      if (!im) return { tipo: 'paragrafo', texto: '[[imagem ' + b.n + ']]' };
      usadas[b.n] = true;
      var h = Math.round(LARG * im.h / im.w), w = LARG;
      if (h > MAXH) { w = Math.round(LARG * MAXH / h); h = MAXH; }
      var f = { arquivo: im.arquivo, descricao: im.nome || ('Imagem ' + b.n), w: w, h: h, x: 0.5, y: 0.5, zoom: 1, n: b.n };
      figuras.push(f);
      return { tipo: 'imagem', figura: f };
    }).filter(Boolean);
    var faltando = itens.filter(function (b) { return b.tipo === 'paragrafo' && /^\[\[imagem \d+\]\]$/.test(b.texto); }).length;

    // Destaques automáticos (só visual): avisos, frases curtas e listas em cartões.
    var avisos = 0, frases = 0, cartoes = 0;
    var fraseNaSecao = false, depoisDeTitulo = true;
    itens = itens.map(function (b) {
      if (b.tipo === 'secao') { fraseNaSecao = false; depoisDeTitulo = true; return b; }
      var era = depoisDeTitulo; depoisDeTitulo = false;
      if (!comDestaques) return b;
      if (b.tipo === 'paragrafo') {
        var puro = M.semMarcas(b.texto).trim();
        var av = AVISO.exec(b.texto);
        if (av) { avisos++; return { tipo: 'aviso', nivel: tipoAviso(av[1]), texto: b.texto, icone: { alerta: 'alerta', info: 'info', dica: 'lampada' }[tipoAviso(av[1])] }; }
        var frasesNoTexto = (puro.match(/[.!?](\s|$)/g) || []).length;
        if (estilo === 'elaborada' && !era && !fraseNaSecao && puro.length >= 30 && puro.length <= 150 && frasesNoTexto <= 1 && !/:$/.test(puro)) {
          fraseNaSecao = true; frases++;
          return { tipo: 'frase', texto: b.texto };
        }
      }
      if (b.tipo === 'lista' && estilo === 'elaborada' && b.itens.length >= 2 && b.itens.length <= 6 &&
        b.itens.every(function (it) { return M.semMarcas(it).length <= 120; })) {
        cartoes++;
        return { tipo: 'cartoes', itens: b.itens, icones: b.itens.map(function () { return 'check'; }) };
      }
      return b;
    });

    // Espaços sugeridos para imagem/ilustração: depois do 1º parágrafo das seções com mais texto e sem imagem.
    var espacos = 0;
    if (comEspacos) {
      var secs = [], atual = null;
      itens.forEach(function (b, i) {
        if (b.tipo === 'secao' && !b.sub) { atual = { i: i, titulo: b.titulo, chars: 0, temImg: false, primeiroPar: -1 }; secs.push(atual); return; }
        if (!atual) return;
        if (b.tipo === 'imagem') atual.temImg = true;
        if (b.texto) atual.chars += M.semMarcas(b.texto).length;
        if (b.itens) atual.chars += b.itens.join(' ').length;
        if (atual.primeiroPar < 0 && b.tipo === 'paragrafo') atual.primeiroPar = i;
      });
      var limite = Math.max(1, Math.ceil(secs.length / 2)), ultimo = -9, inserir = [];
      secs.forEach(function (s, k) {
        if (inserir.length >= limite || s.temImg || s.chars < 280 || s.primeiroPar < 0 || k - ultimo < 2) return;
        inserir.push({ depois: s.primeiroPar, titulo: s.titulo }); ultimo = k;
      });
      for (var q = inserir.length - 1; q >= 0; q--) {
        itens.splice(inserir[q].depois + 1, 0, { tipo: 'espaco', sugestao: inserir[q].titulo });
      }
      espacos = inserir.length;
    }

    var comTabela = estilo === 'interno' && dados.tabelaCabecalho !== 'Sem tabela de cabeçalho';
    var secoes = itens.filter(function (b) { return b.tipo === 'secao'; }).length;
    var caracteres = M.contar(dados.texto);
    var nomeEstilo = estilo === 'elaborada' ? 'Cartilha elaborada' : 'Documento interno';
    return {
      variante: 'documento', estilo: estilo, tamanho: tam, pagina: T, margem: MARG, larguraTexto: LARG,
      caracteres: caracteres, blocos: itens, figuras: figuras, comTabela: comTabela,
      fichaSoPrimeira: estilo === 'interno' && dados.cabecalhoRepetir === 'Só na primeira página',
      ficha: {
        titulo: limpar(dados.titulo), nominacao: limpar(dados.nominacao) || limpar(dados.titulo), area: limpar(dados.donoProcesso) || limpar(dados.area) || '—', classificacao: dados.classificacao || 'Interno',
        dataAprovacao: dataBR(dados.dataAprovacao), dataRevisao: dataBR(dados.dataRevisao), versao: limpar(dados.versao) || '1.0'
      },
      realces: (formato.formatacao && formato.formatacao.realces) || [],
      chips: [nomeEstilo, tam, estilo === 'interno' ? (comTabela ? 'Com tabela de cabeçalho' : 'Sem tabela de cabeçalho') : null, secoes + (secoes === 1 ? ' seção' : ' seções')]
        .concat(figuras.length ? [figuras.length + (figuras.length === 1 ? ' imagem' : ' imagens')] : [])
        .concat(espacos ? [espacos + (espacos === 1 ? ' espaço para imagem' : ' espaços para imagem')] : []).filter(Boolean),
      porque: [
        nomeEstilo + ' em ' + tam + ' (' + T.mm[0] + ' × ' + T.mm[1] + ' mm).',
        'O texto entra exatamente como veio: só o visual muda.',
        secoes ? secoes + ' títulos de seção encontrados' + (comIcones ? ', cada um com um ícone pelo assunto.' : '.') : 'Nenhum título de seção encontrado: linhas curtas sozinhas, sem ponto final, viram seção.',
        estilo === 'interno' ? (comTabela ? 'Tabela de cabeçalho em todas as páginas (no Word, fica no cabeçalho da página).' : 'Sem tabela de cabeçalho: só a faixa de formas no topo.') : 'Aberturas de seção com número grande, ícone e linha; sem a tabela de ficha.',
        avisos ? avisos + ' parágrafo(s) que começam com "Importante", "Atenção", "Dica"… viraram caixa de aviso.' : null,
        frases ? frases + ' frase(s) curta(s) em destaque (uma por seção, no máximo).' : null,
        cartoes ? cartoes + ' lista(s) curta(s) em cartões com ícone.' : null,
        espacos ? espacos + ' espaço(s) sugerido(s) para imagem ou ilustração: troque pela imagem no PowerPoint ou no Word, ou desligue em "Espaços para imagens".' : null,
        figuras.length ? figuras.length + ' imagem(ns) do computador no meio do texto, na largura do texto e com os cantos da marca.' : null
      ].filter(Boolean).concat(faltando ? ['Atenção: ' + faltando + ' marcação(ões) [[imagem N]] sem imagem enviada com esse número.'] : [])
    };
  }

  /* ---------- Formatação simples dentro do texto ---------- */
  function segmentos(t) {
    // devolve [{t, b, i, h}] a partir de **negrito**, *itálico* e ==(cor)realce==
    var out = [];
    var re = /\*\*([\s\S]+?)\*\*|==\(([a-z0-9-]+)\)([\s\S]+?)==|==([\s\S]+?)==|(^|[^*\w])\*(?=\S)([^*\n]+?)\*(?!\*)|\^\^\(([a-z0-9-]+)\)([\s\S]+?)\^\^/g;
    var i = 0, m;
    while ((m = re.exec(t))) {
      var ini = m.index + (m[5] ? m[5].length : 0);
      if (ini > i) out.push({ t: t.slice(i, ini) });
      if (m[1] != null) out.push({ t: m[1], b: true });
      else if (m[3] != null) out.push({ t: m[3], h: m[2] });
      else if (m[4] != null) out.push({ t: m[4], h: 'citrico' });
      else if (m[8] != null) out.push({ t: m[8], cor: m[7] });
      else out.push({ t: m[6], i: true });
      i = re.lastIndex;
    }
    if (i < t.length) out.push({ t: t.slice(i) });
    return out;
  }

  function corRealce(plano, marca, id) {
    var r = (plano.realces || []).filter(function (x) { return x.id === id; })[0] || (plano.realces || [])[0];
    return r ? (marca.cores[r.cor] || r.cor) : marca.cores.citrico;
  }
  /* Box: a cor escolhida no realce (o cítrico entra mais claro, para o texto ler bem num parágrafo inteiro). */
  function misturar(hexa, comBranco) {
    var h = String(hexa || '').replace('#', '');
    if (h.length !== 6) return hexa;
    var c = [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16); });
    return '#' + c.map(function (v) { return ('0' + Math.round(v + (255 - v) * comBranco).toString(16)).slice(-2); }).join('');
  }
  function corBox(plano, marca, id) {
    if (!id) return marca.cores.apoioAreia;
    var cor = corRealce(plano, marca, id);
    return id === 'citrico' ? misturar(cor, 0.55) : cor;
  }
  /* Mosaico 2027 vetorial (o mesmo do Key Art) para a capa da cartilha elaborada. */
  function mosaicoCapa(w, h, semente) {
    var KA = raiz.UnimedKeyArt;
    if (!KA || !KA.mosaicoSvg) return null;
    var P = Object.assign({ petroleo: '#00433f', verdeEscuro: '#005941', institucional: '#00995d', citrico: '#d3d92b', agua: '#199975', amarelo: '#f9b000', laranja: '#f47920', azul: '#7dcbdb' },
      ((raiz.UnimedTendencias || {}).keyArt || {}).paleta || {});
    var T = Math.round(w / 6), cols = 6, rows = Math.max(1, Math.round(h / T));
    var svg = KA.mosaicoSvg(cols * T, rows * T, T, cols, rows, P, KA.sorteio(KA.semente(semente || 'cartilha')))
      .replace(/<svg /g, '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/ style="[^"]*"/, '');
    return { src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), w: cols * T, h: rows * T };
  }
  function rasterizar(src, w, h) {
    return new Promise(function (ok, falha) {
      var img = new Image();
      img.onload = function () {
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        cv.toBlob(function (b) { if (!b) return falha(new Error('mosaico')); b.arrayBuffer().then(function (d) { ok({ dados: d, w: w, h: h }); }, falha); }, 'image/png');
      };
      img.onerror = function () { falha(new Error('mosaico')); };
      img.src = src;
    });
  }
  var TINTAS = { alerta: ['#fdeadb', '#f47920'], info: ['#e4f3f5', '#00995d'], dica: ['#fff5cf', '#b07d00'] };

  function fontes(marca, base) {
    var a = (marca.tipografia && marca.tipografia.arquivos) || [];
    return a.map(function (x) {
      return '@font-face{font-family:"' + x.familia + '";src:url(' + url(base, x.arquivo) + ') format("woff2");font-weight:' + x.peso + ';font-style:' + (x.estilo || 'normal') + ';}';
    }).join('');
  }

  /* ---------- Prévia, PDF, PowerPoint e HTML: páginas no tamanho escolhido ---------- */
  function render(plano, dados, marca, opcoes) {
    opcoes = opcoes || {};
    var base = opcoes.baseUrl || '';
    var c = marca.cores, F = marca.tipografia.familia;
    var FS = marca.tipografia.familiaSlab || "'Unimed Slab', Georgia, serif";
    var f = plano.ficha, T = plano.pagina || TAMANHOS.A4, k = T.k, el = plano.estilo === 'elaborada';
    function P(n) { return (Math.round(n * k * 100) / 100) + 'px'; }
    var r27 = marca.recursos2027 || {};
    function icone(nome, cor) { return '<img data-x="img" alt="" src="' + Ic().dataUrl(nome, cor || c.verdeEscuro) + '">'; }
    function rico(t) {
      return segmentos(t).map(function (s) {
        var x = esc(s.t);
        if (s.b) return '<strong>' + x + '</strong>';
        if (s.i) return '<em>' + x + '</em>';
        if (s.cor) { var ct = raiz.UnimedMotor.corDaPaleta(s.cor); return ct ? '<span style="color:' + (ct.id === 'branco' ? '#ffffff' : ct.fundo) + ';">' + x + '</span>' : x; }
        if (s.h) return '<span style="background:' + corRealce(plano, marca, s.h) + ';color:' + c.verdeEscuro + ';border-radius:999px;padding:0 ' + P(6) + ';-webkit-box-decoration-break:clone;box-decoration-break:clone;">' + x + '</span>';
        return x;
      }).join('');
    }
    function lista(itens, classe) { return '<ul class="bl ' + (classe || '') + '">' + itens.map(function (i) { return '<li data-x="texto"><span class="bul" data-x="caixa"></span>' + rico(i) + '</li>'; }).join('') + '</ul>'; }

    var blocos = plano.blocos.map(function (b) {
      if (b.tipo === 'secao') {
        if (el && !b.sub) {
          var nn = /^\d$/.test(b.numero) ? '0' + b.numero : b.numero;
          return '<div class="bl sec-el"><div class="sec-topo"><span class="sec-n" data-x="texto">' + esc(nn) + '</span>' +
            (b.icone ? '<span class="sec-ico" data-x="caixa">' + icone(b.icone, c.verdeEscuro) + '</span>' : '') +
            '</div><h2 data-x="texto">' + esc(b.titulo) + '</h2><div class="sec-linha" data-x="caixa"></div></div>';
        }
        if (el) return '<div class="bl sub-el">' + (b.icone ? '<span class="sub-ico" data-x="caixa">' + icone(b.icone, c.institucional) + '</span>' : '') + '<h3 data-x="texto">' + esc(b.titulo) + '</h3></div>';
        return '<div class="bl sec' + (b.sub ? ' sub' : '') + '"><span class="num" data-x="caixa"><span data-x="texto">' + esc(b.numero) + '</span></span><h2 data-x="texto">' + esc(b.titulo) + '</h2>' +
          (b.icone && !b.sub ? '<span class="sec-ico-i" data-x="caixa">' + icone(b.icone, c.verdeEscuro) + '</span>' : '') + '</div>';
      }
      if (b.tipo === 'imagem') {
        var fg = b.figura;
        return '<figure class="bl figura"><img data-x="img" src="' + esc(fg.src || fg.arquivo) + '" alt="' + esc(fg.descricao) + '" style="width:' + fg.w + 'px;height:' + fg.h + 'px;border-radius:' + P(14) + ' ' + P(14) + ' 0 ' + P(14) + ';"></figure>';
      }
      if (b.tipo === 'lista') return lista(b.itens);
      if (b.tipo === 'box') {
        var fundo = corBox(plano, marca, b.cor);
        var partes = b.partes && b.partes.length ? b.partes : [{ tipo: 'paragrafo', texto: b.texto }];
        var miolo = partes.map(function (pt, ix) {
          if (pt.tipo === 'lista') return lista(pt.itens, 'na-box');
          var m = ix === 0 ? /^([^:]{2,60}):\s+([\s\S]+)$/.exec(pt.texto) : null;
          var puro = M.semMarcas(pt.texto);
          return m && puro.indexOf(':') < 62 ? '<p data-x="texto"><b class="termo">' + esc(M.semMarcas(m[1])) + ':</b> ' + rico(m[2]) + '</p>' : '<p data-x="texto">' + rico(pt.texto) + '</p>';
        }).join('');
        return '<div class="bl conceito" data-x="caixa" style="background:' + fundo + ';">' + miolo + '</div>';
      }
      if (b.tipo === 'aviso') {
        var t = TINTAS[b.nivel] || TINTAS.info;
        return '<div class="bl aviso" data-x="caixa" style="background:' + t[0] + ';"><span class="av-ico" data-x="caixa">' + icone(b.icone, t[1]) + '</span><p data-x="texto">' + rico(b.texto) + '</p></div>';
      }
      if (b.tipo === 'frase') return '<div class="bl frase"><span class="aspas" data-x="caixa"></span><p data-x="texto">' + rico(b.texto) + '</p></div>';
      if (b.tipo === 'cartoes') {
        return '<div class="bl cartoes' + (b.itens.length % 2 ? ' impar' : '') + '">' + b.itens.map(function (it, ix) {
          return '<div class="cartao" data-x="caixa"><span class="ct-ico" data-x="caixa">' + icone(b.icones[ix] || 'check', c.institucional) + '</span><p data-x="texto">' + rico(it) + '</p></div>';
        }).join('') + '</div>';
      }
      if (b.tipo === 'espaco') {
        return '<div class="bl espaco" data-x="caixa" data-espaco="1">' + icone('imagem', c.institucional) +
          '<p class="esp-t" data-x="texto">Espaço para imagem ou ilustração</p><p class="esp-s" data-x="texto">Sugestão: algo que mostre "' + esc(b.sugestao) + '"</p></div>';
      }
      return '<p class="bl" data-x="texto">' + rico(b.texto) + '</p>';
    }).join('');

    // Cabeçalho das páginas internas.
    var formas = r27.mosaico ? '<img class="formas" data-x="img" src="' + esc(url(base, r27.mosaico)) + '" alt="">' : '';
    var cab;
    if (el) {
      cab = '<div class="cabeca cab-el"><p class="run" data-x="texto">' + esc(f.titulo) + '</p>' + formas + '</div>';
    } else {
      cab = '<div class="cabeca">' + formas +
        (plano.comTabela === false ? '' : (function () {
          function td(n, rot, val, cls) { return '<td colspan="' + n + '"' + (cls ? ' class="' + cls + '"' : '') + ' data-x="caixa"><span class="rot" data-x="texto">' + rot + '</span><span class="val" data-x="texto">' + esc(val) + '</span></td>'; }
          return '<table class="ficha" data-x="caixa"><tr>' + td(6, 'Nominação do documento', f.nominacao, 'destaque') + '</tr>' +
            '<tr>' + td(3, 'Área | Dono do processo', f.area) + td(3, 'Classificação da informação', f.classificacao) + '</tr>' +
            '<tr>' + td(2, 'Data da 1ª aprovação', f.dataAprovacao) + td(2, 'Data da última revisão', f.dataRevisao) + td(2, 'Versão', f.versao) + '</tr></table>';
        })()) + '</div>';
    }

    var capa;
    if (el) {
      capa = '<div class="pagina capa-el" data-x="pagina"><div class="ce-fundo" data-x="caixa"></div>' +
        (function () { var mz = mosaicoCapa(T.w, Math.round(T.w / 3), f.titulo); return mz ? '<img class="ce-mosaico" data-x="img" src="' + mz.src + '" alt="" style="height:' + Math.round(T.w * mz.h / mz.w) + 'px;">' : ''; })() +
        '<img class="capa-logo ce-logo" data-x="img" src="' + esc(url(base, 'assets/logos/unimed-box.png')) + '" alt="Unimed Uberlândia">' +
        '<div class="ce-miolo"><p class="capa-chapeu" data-x="texto">' + esc(f.area) + '</p><h1 data-x="texto">' + esc(f.titulo) + '</h1><div class="capa-barra" data-x="caixa"></div>' +
        '<p class="ce-rodape" data-x="texto">Versão ' + esc(f.versao) + ' · ' + esc(f.classificacao) + '</p></div></div>';
    } else {
      capa = '<div class="pagina capa" data-x="pagina"><div class="capa-card" data-x="caixa">' +
        '<img class="capa-logo" data-x="img" src="' + esc(url(base, 'assets/logos/unimed-box.png')) + '" alt="Unimed Uberlândia">' +
        '<div class="capa-miolo"><p class="capa-chapeu" data-x="texto">' + esc(f.area) + '</p><h1 data-x="texto">' + esc(f.titulo) + '</h1><div class="capa-barra" data-x="caixa"></div></div>' +
        '<p class="capa-rodape" data-x="texto">Versão ' + esc(f.versao) + ' · ' + esc(f.classificacao) + '<br><b>Unimed Uberlândia</b></p></div></div>';
    }

    var mg = plano.margem || 60;
    var css = fontes(marca, base) +
      'html,body{margin:0;padding:0;background:#e8e4de;}*{box-sizing:border-box;}' +
      'body{font-family:' + F + ';color:' + c.texto + ';padding:20px;}' +
      '.pagina{position:relative;width:' + T.w + 'px;height:' + T.h + 'px;margin:0 auto 20px;background:#fff;overflow:hidden;}' +
      // capa do documento interno
      '.capa{padding:' + P(40) + ';}.capa-card{position:relative;height:100%;border-radius:' + P(4) + ' ' + P(28) + ' ' + P(28) + ' ' + P(28) + ';background:linear-gradient(160deg,' + c.institucional + ' 0%,' + c.verdeEscuro + ' 100%);background-color:' + c.verdeEscuro + ';color:#fff;padding:' + P(64) + ' ' + P(60) + ';}' +
      '.capa-logo{width:' + P(170) + ';height:auto;display:block;}.capa-miolo{position:absolute;left:' + P(60) + ';right:' + P(60) + ';top:42%;}' +
      '.capa-chapeu{margin:0 0 ' + P(16) + ';font-size:' + P(14) + ';font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:' + c.citrico + ';}' +
      '.capa h1,.capa-el h1{margin:0;font-size:' + P(44) + ';line-height:1.02;font-weight:900;text-transform:uppercase;letter-spacing:-.01em;color:#fff;}' +
      '.capa-barra{width:' + P(84) + ';height:' + P(5) + ';background:' + c.citrico + ';margin-top:' + P(26) + ';}' +
      '.capa-rodape{position:absolute;left:' + P(60) + ';bottom:' + P(52) + ';margin:0;font-size:' + P(13) + ';line-height:1.6;color:rgba(255,255,255,.85);}.capa-rodape b{color:#fff;}' +
      // capa da cartilha elaborada
      '.ce-fundo{position:absolute;inset:0;background:' + c.verdeEscuro + ';}' +
      '.ce-mosaico{position:absolute;left:0;right:0;bottom:0;width:100%;height:auto;display:block;}' +
      '.ce-logo{position:absolute;left:' + P(64) + ';top:' + P(64) + ';}' +
      '.ce-miolo{position:absolute;left:' + P(64) + ';right:' + P(64) + ';top:' + P(300) + ';}' +
      '.capa-el h1{font-size:' + P(54) + ';text-transform:none;font-family:' + FS + ';font-weight:700;line-height:1.04;}' +
      '.ce-rodape{margin:' + P(22) + ' 0 0;font-size:' + P(13) + ';color:rgba(255,255,255,.8);}' +
      // páginas internas
      '.corpo{padding:' + mg + 'px;}.cabeca{margin-bottom:' + P(30) + ';}.cab-el{margin-bottom:' + P(34) + ';}.formas{display:block;height:' + P(34) + ';width:auto;margin:0 0 ' + P(10) + ' auto;}' +
      '.cab-el{display:flex;align-items:center;justify-content:space-between;gap:' + P(20) + ';border-bottom:1px solid ' + c.borda + ';padding-bottom:' + P(12) + ';}.cab-el .formas{height:' + P(26) + ';margin:0;}' +
      '.run{margin:0;font-size:' + P(11) + ';font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:' + c.textoSuave + ';}' +
      '.ficha{width:100%;border-collapse:separate;border-spacing:0;border:1px solid ' + c.borda + ';border-radius:' + P(4) + ' ' + P(12) + ' ' + P(12) + ' ' + P(12) + ';overflow:hidden;table-layout:fixed;}' +
      '.ficha td{border-top:1px solid ' + c.borda + ';border-left:1px solid ' + c.borda + ';padding:' + P(6) + ' ' + P(10) + ' ' + P(7) + ';vertical-align:top;}.ficha tr:first-child td{border-top:0;}.ficha td:first-child{border-left:0;}' +
      '.ficha td.destaque{background:' + c.apoioVerde + ';}' +
      '.rot{display:block;font-size:' + P(8) + ';font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:' + c.textoSuave + ';}' +
      '.val{display:block;margin-top:2px;font-size:' + P(11) + ';font-weight:800;text-transform:uppercase;color:' + c.verdeEscuro + ';line-height:1.3;}' +
      '.conteudo{position:absolute;left:' + mg + 'px;right:' + mg + 'px;bottom:' + P(70) + ';overflow:hidden;}' +
      '.rodape{position:absolute;left:' + mg + 'px;right:' + mg + 'px;bottom:' + P(30) + ';font-size:' + P(10) + ';color:' + c.textoSuave + ';display:flex;justify-content:space-between;}' +
      '.bl{margin:0 0 ' + P(16) + ';}p.bl,.conceito p,.aviso p{font-size:' + P(15) + ';line-height:1.65;text-align:justify;}' +
      // seção do documento interno
      '.sec{display:flex;align-items:center;gap:' + P(12) + ';margin:' + P(30) + ' 0 ' + P(14) + ';}.sec:first-child{margin-top:0;}' +
      '.num{flex:none;width:' + P(34) + ';height:' + P(34) + ';border-radius:' + P(10) + ' ' + P(10) + ' ' + P(10) + ' ' + P(3) + ';background:' + c.institucional + ';color:#fff;font-weight:800;font-size:' + P(15) + ';display:flex;align-items:center;justify-content:center;}' +
      '.sec h2{margin:0;flex:1;font-size:' + P(22) + ';line-height:1.2;font-weight:800;color:' + c.verdeEscuro + ';}' +
      '.sec-ico-i{flex:none;width:' + P(34) + ';height:' + P(34) + ';border-radius:50%;background:' + c.apoioVerde + ';display:flex;align-items:center;justify-content:center;}.sec-ico-i img{width:' + P(18) + ';height:' + P(18) + ';display:block;}' +
      '.sec.sub .num{width:auto;min-width:' + P(34) + ';height:' + P(26) + ';padding:0 ' + P(6) + ';font-size:' + P(12) + ';background:' + c.apoioVerde + ';color:' + c.verdeEscuro + ';}.sec.sub h2{font-size:' + P(17) + ';}' +
      // seção da cartilha elaborada
      '.sec-el{margin:' + P(34) + ' 0 ' + P(18) + ';}.sec-el:first-child{margin-top:' + P(4) + ';}' +
      '.sec-topo{display:flex;align-items:center;justify-content:space-between;}' +
      '.sec-n{font-size:' + P(46) + ';line-height:1;font-weight:900;color:' + c.institucional + ';letter-spacing:-.02em;}' +
      '.sec-ico{width:' + P(48) + ';height:' + P(48) + ';border-radius:' + P(14) + ' ' + P(14) + ' 0 ' + P(14) + ';background:' + c.apoioVerde + ';display:flex;align-items:center;justify-content:center;}.sec-ico img{width:' + P(24) + ';height:' + P(24) + ';display:block;}' +
      '.sec-el h2{margin:' + P(10) + ' 0 0;font-family:' + FS + ';font-size:' + P(28) + ';line-height:1.12;font-weight:700;color:' + c.verdeEscuro + ';}' +
      '.sec-linha{width:' + P(56) + ';height:' + P(4) + ';background:' + c.citrico + ';margin-top:' + P(14) + ';}' +
      '.sub-el{display:flex;align-items:center;gap:' + P(10) + ';margin:' + P(26) + ' 0 ' + P(12) + ';}.sub-ico{flex:none;width:' + P(28) + ';height:' + P(28) + ';border-radius:50%;background:' + c.apoioVerde + ';display:flex;align-items:center;justify-content:center;}.sub-ico img{width:' + P(15) + ';height:' + P(15) + ';display:block;}' +
      '.sub-el h3{margin:0;font-size:' + P(18) + ';line-height:1.25;font-weight:800;color:' + c.verdeEscuro + ';}' +
      // listas, box, avisos, frases, cartões e espaços
      'ul.bl{padding:0;list-style:none;}ul.bl li{position:relative;padding-left:' + P(20) + ';font-size:' + P(15) + ';line-height:1.6;margin-bottom:' + P(8) + ';text-align:justify;}' +
      'ul.bl li .bul{position:absolute;left:2px;top:' + P(9) + ';width:' + P(7) + ';height:' + P(7) + ';background:' + c.institucional + ';border-radius:2px 2px 0 2px;}' +
      '.conceito{border-radius:' + P(4) + ' ' + P(14) + ' ' + P(14) + ' ' + P(14) + ';padding:' + P(16) + ' ' + P(20) + ';}.conceito p{margin:0 0 ' + P(8) + ';font-size:' + P(14) + ';}.conceito>*:last-child{margin-bottom:0;}' +
      '.conceito ul.na-box{margin:0 0 ' + P(8) + ';}.conceito ul.na-box li{font-size:' + P(14) + ';margin-bottom:' + P(4) + ';}.conceito ul.na-box li .bul{background:' + c.verdeEscuro + ';}' +
      '.termo{font-weight:800;color:' + c.verdeEscuro + ';}strong{font-weight:700;color:' + c.verdeEscuro + ';}' +
      '.aviso{display:flex;gap:' + P(14) + ';align-items:flex-start;border-radius:' + P(14) + ' ' + P(14) + ' 0 ' + P(14) + ';padding:' + P(14) + ' ' + P(18) + ';}.aviso p{margin:0;font-size:' + P(14) + ';}' +
      '.av-ico{flex:none;width:' + P(32) + ';height:' + P(32) + ';border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;}.av-ico img{width:' + P(18) + ';height:' + P(18) + ';display:block;}' +
      '.frase{margin:' + P(26) + ' 0 ' + P(26) + ';}.aspas{display:block;width:' + P(40) + ';height:' + P(6) + ';border-radius:' + P(3) + ' ' + P(3) + ' 0 ' + P(3) + ';background:' + c.citrico + ';margin-bottom:' + P(12) + ';}' +
      '.frase p{margin:0;font-family:' + FS + ';font-size:' + P(21) + ';line-height:1.35;font-weight:700;color:' + c.verdeEscuro + ';text-align:left;}' +
      '.cartoes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:' + P(12) + ';}' +
      '.cartao{display:flex;gap:' + P(12) + ';align-items:flex-start;background:#fff;border:1px solid ' + c.apoioVerde + ';border-radius:' + P(14) + ' ' + P(14) + ' 0 ' + P(14) + ';padding:' + P(14) + ';}' +
      '.ct-ico{flex:none;width:' + P(30) + ';height:' + P(30) + ';border-radius:50%;background:' + c.apoioVerde + ';display:flex;align-items:center;justify-content:center;}.ct-ico img{width:' + P(16) + ';height:' + P(16) + ';display:block;}' +
      '.cartoes.impar .cartao:last-child{grid-column:1/-1;}.cartao p{margin:0;font-size:' + P(14) + ';line-height:1.5;}' +
      '.espaco{height:' + P(210) + ';border:2px dashed ' + c.apoioVerde + ';border-radius:' + P(16) + ' ' + P(16) + ' 0 ' + P(16) + ';background:#f4faf7;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:' + P(6) + ';text-align:center;}' +
      '.espaco>img{width:' + P(34) + ';height:' + P(34) + ';opacity:.8;margin-bottom:' + P(4) + ';}.esp-t{margin:0;font-size:' + P(13) + ';font-weight:700;color:' + c.verdeEscuro + ';}.esp-s{margin:0;font-size:' + P(11) + ';color:' + c.textoSuave + ';max-width:80%;}' +
      '.figura{margin:' + P(6) + ' 0 ' + P(18) + ';text-align:center;}.figura img{display:inline-block;}' +
      '#fonte{position:absolute;left:-9999px;top:0;width:' + (T.w - 2 * mg) + 'px;}' +
      '@media print{body{padding:0;background:#fff}.pagina{margin:0;page-break-after:always}}';

    // Paginação no navegador: mede cada bloco e abre página nova quando não cabe.
    // Título de seção nunca fica sozinho no fim da página: desce com o bloco seguinte.
    var script = '(function(){if(window.frameElement&&/html2canvas/.test(window.frameElement.className||""))return;' +
      'var fonte=document.getElementById("fonte"),molde=document.getElementById("molde"),lugar=document.getElementById("paginas");' +
      'var SO1=' + (plano.fichaSoPrimeira ? 'true' : 'false') + ';' +
      'function pagina(){var p=molde.firstElementChild.cloneNode(true);lugar.appendChild(p);if(SO1&&lugar.children.length>1){var tf=p.querySelector(".ficha");if(tf)tf.remove();}var c=p.querySelector(".conteudo");var cb=p.querySelector(".cabeca");c.style.top=(cb.offsetTop+cb.offsetHeight+(parseFloat(getComputedStyle(cb).marginBottom)||0))+"px";return c;}' +
      'function titulo(e){return e&&(e.classList.contains("sec")||e.classList.contains("sec-el")||e.classList.contains("sub-el"));}' +
      'var vez=0;function montar(){var minha=++vez;lugar.innerHTML="";var bl=Array.prototype.slice.call(fonte.children).map(function(b){return b.cloneNode(true);});var c=pagina();' +
      'bl.forEach(function(b){c.appendChild(b);if(c.scrollHeight>c.clientHeight+1&&c.children.length>1){c.removeChild(b);' +
      'var ant=c.lastElementChild;var leva=titulo(ant)&&c.children.length>1;if(leva)c.removeChild(ant);c=pagina();if(leva)c.appendChild(ant);c.appendChild(b);}});' +
      'if(minha!==vez)return;var ps=lugar.querySelectorAll(".pagina");for(var i=0;i<ps.length;i++){ps[i].querySelector(".pg").textContent="Página "+(i+2)+" de "+(ps.length+1);}' +
      'try{parent.postMessage({tipo:"unimed-paginado"},"*");}catch(e){}}' +
      'montar();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(montar);})();';

    return '<!doctype html>\n<!-- Documento ' + esc(opcoes.codigo || '') + ' · ' + (el ? 'Cartilha elaborada' : 'Documento interno') + ' · ' + plano.tamanho + ' -->\n<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(f.titulo) + '</title><style>' + css + '</style></head><body>' +
      '<div data-x="peca" style="width:' + T.w + 'px;margin:0 auto;">' + capa +
      '<div id="paginas"></div></div>' +
      '<div id="molde" hidden><div class="pagina corpo" data-x="pagina">' + cab + '<div class="conteudo"></div><div class="rodape"><span data-x="texto">Unimed Uberlândia · ' + esc(f.classificacao) + '</span><span class="pg" data-x="texto"></span></div></div></div>' +
      '<div id="fonte">' + blocos + '</div>' +
      '<script>' + script + '<\/script></body></html>';
  }

  /* ---------- Word (.docx) ----------
     Feito para abrir igual no Word, no Word Online e no Word do celular:
     só tabelas, parágrafos e imagens na linha do texto (nada flutuante),
     modo de compatibilidade atual, fonte com substituta declarada (Arial)
     e marcadores de lista de verdade. */
  var TW_MM = 56.6929; // twips por mm
  var EMU_PX = 9525;
  function x(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function hex(c) { return String(c || '').replace('#', '').toUpperCase(); }

  async function docx(plano, dados, marca, opcoes) {
    opcoes = opcoes || {};
    var base = opcoes.baseUrl || '';
    var c = marca.cores, f = plano.ficha, T = plano.pagina || TAMANHOS.A4, k = T.k, el = plano.estilo === 'elaborada';
    var FONTE = 'Unimed Sans', SLAB = 'Unimed Slab';
    var zip = new raiz.JSZip();
    function S(pt) { return Math.max(12, Math.round(pt * 2 * k)); } // tamanho em meios-pontos, na escala da página

    async function png(caminho) {
      var r = await fetch(url(base, caminho));
      if (!r.ok) throw new Error('imagem ' + caminho);
      var b = await r.arrayBuffer();
      var v = new DataView(b);
      return { dados: b, w: v.getUint32(16), h: v.getUint32(20) };
    }
    var imgs = {};
    try { imgs.logo = await png('assets/logos/unimed-box.png'); } catch (e) { /* segue sem */ }
    try { if (marca.recursos2027 && marca.recursos2027.mosaico) imgs.formas = await png(marca.recursos2027.mosaico); } catch (e) { /* segue sem */ }
    if (el) { try { var mzc = mosaicoCapa(1200, 400, f.titulo); if (mzc) imgs.mosaico = await rasterizar(mzc.src, mzc.w, mzc.h); } catch (e) { /* segue sem */ } }

    // Ícones: PNG gerados no navegador, um arquivo por ícone+cor.
    var icones = {}, idIco = 0;
    async function icone(nome, cor) {
      var chave = nome + '-' + hex(cor);
      if (!icones[chave]) {
        try { icones[chave] = { rid: 'rIdIco' + (++idIco), arq: 'ico' + idIco + '.png', dados: await Ic().png(nome, cor, 160) }; }
        catch (e) { icones[chave] = null; }
      }
      return icones[chave];
    }
    // Pré-carrega os ícones que o documento usa (o Word é montado depois, de forma síncrona).
    var TINT = TINTAS;
    for (var bi = 0; bi < plano.blocos.length; bi++) {
      var bb = plano.blocos[bi];
      if (bb.tipo === 'secao' && bb.icone) await icone(bb.icone, el && bb.sub ? c.institucional : c.verdeEscuro);
      if (bb.tipo === 'aviso') await icone(bb.icone, (TINT[bb.nivel] || TINT.info)[1]);
      if (bb.tipo === 'cartoes') for (var ci = 0; ci < bb.itens.length; ci++) await icone(bb.icones[ci] || 'check', c.institucional);
      if (bb.tipo === 'espaco') await icone('imagem', c.institucional);
    }
    function ic(nome, cor) { return icones[nome + '-' + hex(cor)]; }

    function run(t, o) {
      o = o || {};
      var face = o.face || FONTE;
      return '<w:r><w:rPr><w:rFonts w:ascii="' + face + '" w:hAnsi="' + face + '" w:cs="' + face + '"/>' + (o.b ? '<w:b/><w:bCs/>' : '') + (o.i ? '<w:i/>' : '') + (o.caps ? '<w:caps/>' : '') +
        (o.esp ? '<w:spacing w:val="' + o.esp + '"/>' : '') + '<w:color w:val="' + (o.cor || hex(c.texto)) + '"/><w:sz w:val="' + (o.sz || S(12)) + '"/><w:szCs w:val="' + (o.sz || S(12)) + '"/>' +
        (o.fundo ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.fundo + '"/>' : '') + '</w:rPr><w:t xml:space="preserve">' + x(t) + '</w:t></w:r>';
    }
    function runsRicos(t, o) {
      return segmentos(t).map(function (s) {
        var corT = s.cor && raiz.UnimedMotor.corDaPaleta(s.cor);
        return run(s.t, Object.assign({}, o, { b: s.b || (o && o.b), i: s.i, fundo: s.h ? hex(corRealce(plano, marca, s.h)) : null, cor: corT ? hex(corT.fundo) : s.b || s.h ? hex(c.verdeEscuro) : (o && o.cor) }));
      }).join('');
    }
    function par(conteudo, o) {
      o = o || {};
      // Ordem dos elementos exigida pelo formato do Word (o Word Online é rígido com isso).
      var ind = o.ind || o.dir ? '<w:ind' + (o.ind ? ' w:left="' + o.ind[0] + '" w:hanging="' + o.ind[1] + '"' : '') + (o.dir ? ' w:right="' + o.dir + '"' : '') + '/>' : '';
      return '<w:p><w:pPr>' + (o.estilo ? '<w:pStyle w:val="' + o.estilo + '"/>' : '') + (o.keep ? '<w:keepNext/>' : '') +
        (o.lista ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="' + o.lista + '"/></w:numPr>' : '') +
        (o.borda ? '<w:pBdr><w:' + (o.borda[2] || 'top') + ' w:val="single" w:sz="' + o.borda[0] + '" w:space="' + (o.borda[3] || 1) + '" w:color="' + o.borda[1] + '"/></w:pBdr>' : '') +
        '<w:spacing w:before="' + (o.antes || 0) + '" w:after="' + (o.depois == null ? 200 : o.depois) + '" w:line="' + (o.linha || 396) + '" w:lineRule="auto"/>' +
        ind + '<w:jc w:val="' + (o.jc || 'both') + '"/></w:pPr>' + conteudo + '</w:p>';
    }
    var idImg = 1;
    function desenho(rid, wPx, hPx, nome) {
      var cx = Math.round(wPx * EMU_PX), cy = Math.round(hPx * EMU_PX), id = idImg++;
      return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + id + '" name="' + nome + '"/>' +
        '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
        '<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="' + id + '" name="' + nome + '.png"/><pic:cNvPicPr/></pic:nvPicPr>' +
        '<pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
        '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
    }
    function icoRun(nome, cor, px) { var q = ic(nome, cor); return q ? desenho(q.rid, px, px, 'icone-' + nome) : ''; }
    function celula(w, conteudo, o) {
      o = o || {};
      var bd = o.borda ? '<w:tcBorders>' + ['top', 'left', 'bottom', 'right'].map(function (kk) { return '<w:' + kk + ' w:val="' + (o.borda[1] || 'single') + '" w:sz="' + (o.borda[2] || 8) + '" w:space="0" w:color="' + o.borda[0] + '"/>'; }).join('') + '</w:tcBorders>' : '';
      return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (o.span ? '<w:gridSpan w:val="' + o.span + '"/>' : '') + bd +
        (o.fundo ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.fundo + '"/>' : '') +
        (o.mar ? '<w:tcMar><w:top w:w="' + o.mar[0] + '" w:type="dxa"/><w:left w:w="' + o.mar[1] + '" w:type="dxa"/><w:bottom w:w="' + o.mar[0] + '" w:type="dxa"/><w:right w:w="' + o.mar[1] + '" w:type="dxa"/></w:tcMar>' : '') +
        (o.v ? '<w:vAlign w:val="' + o.v + '"/>' : '') +
        '</w:tcPr>' + conteudo + '</w:tc>';
    }
    function tabela(larguras, linhas, o) {
      o = o || {};
      var bd = o.borda ? '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (kk) { return '<w:' + kk + ' w:val="single" w:sz="4" w:space="0" w:color="' + o.borda + '"/>'; }).join('') + '</w:tblBorders>'
        : '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (kk) { return '<w:' + kk + ' w:val="nil"/>'; }).join('') + '</w:tblBorders>';
      return '<w:tbl><w:tblPr><w:tblW w:w="' + larguras.reduce(function (a, b) { return a + b; }, 0) + '" w:type="dxa"/>' + bd + '<w:tblLayout w:type="fixed"/>' +
        (o.espaco ? '<w:tblCellSpacing w:w="' + o.espaco + '" w:type="dxa"/>' : '') +
        '<w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="0000" w:firstRow="0" w:lastRow="0" w:firstColumn="0" w:lastColumn="0" w:noHBand="1" w:noVBand="1"/></w:tblPr>' +
        '<w:tblGrid>' + larguras.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid>' + linhas + '</w:tbl>';
    }
    function linha(celulas, o) { return '<w:tr>' + (o && o.altura ? '<w:trPr><w:trHeight w:val="' + o.altura + '" w:hRule="' + (o.regra || 'atLeast') + '"/><w:cantSplit/></w:trPr>' : '<w:trPr><w:cantSplit/></w:trPr>') + celulas + '</w:tr>'; }
    var respiro = function (l) { return par('', { depois: 0, linha: l || 160 }); };

    var MARG = T.margemMm;
    var LARG = Math.round((T.mm[0] - 2 * MARG) * TW_MM);
    var col = Math.floor(LARG / 6), grid = [col, col, col, col, col, LARG - col * 5];
    var px2tw = 15; // 1 px (96 dpi) = 15 twips

    // Cabeçalho (todas as páginas, menos a capa).
    function campoFicha(rot, val) {
      return par(run(rot, { b: true, caps: true, sz: S(7), esp: 8, cor: hex(c.textoSuave) }), { depois: 0, linha: 240, jc: 'left' }) +
        par(run(val, { b: true, caps: true, sz: S(9), cor: hex(c.verdeEscuro) }), { depois: 0, linha: 260, jc: 'left' });
    }
    var mar = [70, 140];
    var ficha = tabela(grid,
      linha(celula(LARG, campoFicha('Nominação do documento', f.nominacao), { span: 6, fundo: hex(c.apoioVerde), mar: mar })) +
      linha(celula(col * 3, campoFicha('Área | Dono do processo', f.area), { span: 3, mar: mar }) + celula(LARG - col * 3, campoFicha('Classificação da informação', f.classificacao), { span: 3, mar: mar })) +
      linha(celula(col * 2, campoFicha('Data da 1ª aprovação', f.dataAprovacao), { span: 2, mar: mar }) + celula(col * 2, campoFicha('Data da última revisão', f.dataRevisao), { span: 2, mar: mar }) + celula(LARG - col * 4, campoFicha('Versão', f.versao), { span: 2, mar: mar })),
      { borda: hex(c.borda) });
    var hFormas = Math.round((el ? 26 : 34) * k);
    var formas = imgs.formas ? desenho('rIdFormas', Math.round(hFormas * imgs.formas.w / imgs.formas.h), hFormas, 'formas') : '';
    var NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
    var cabecalho;
    if (el) {
      var cTit = Math.round(LARG * 0.62);
      cabecalho = tabela([cTit, LARG - cTit], linha(
        celula(cTit, par(run(f.titulo, { b: true, caps: true, sz: S(8), esp: 10, cor: hex(c.textoSuave) }), { depois: 0, linha: 240, jc: 'left' }), { v: 'center' }) +
        celula(LARG - cTit, par(formas, { depois: 0, linha: 240, jc: 'right' }), { v: 'center' }))) +
        par('', { depois: 0, linha: 120, borda: [6, hex(c.borda), 'bottom', 4] });
    } else {
      // "Só na primeira página": a tabela vai para o começo do texto; o cabeçalho fica só com a faixa da marca.
      cabecalho = (formas ? par(formas, { depois: 100, linha: 240, jc: 'right' }) : '') + (plano.comTabela === false || plano.fichaSoPrimeira ? '' : ficha);
    }
    var header1 = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ' + NS + '>' + cabecalho + par('', { depois: 0, linha: 240 }) + '</w:hdr>';
    var header2 = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ' + NS + '>' + par('', { depois: 0 }) + '</w:hdr>';
    var footer1 = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ' + NS + '>' +
      par(run('Unimed Uberlândia · ' + f.classificacao + ' · Página ', { sz: S(8), cor: hex(c.textoSuave) }) + '<w:fldSimple w:instr="PAGE">' + run('1', { sz: S(8), cor: hex(c.textoSuave) }) + '</w:fldSimple>' + run(' de ', { sz: S(8), cor: hex(c.textoSuave) }) + '<w:fldSimple w:instr="NUMPAGES">' + run('1', { sz: S(8), cor: hex(c.textoSuave) }) + '</w:fldSimple>', { depois: 0, linha: 240, jc: 'right' }) + '</w:ftr>';
    var footer2 = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ' + NS + '>' + par('', { depois: 0 }) + '</w:ftr>';

    // Capa: bloco verde petróleo (sem degradê, que o Word Online não mostra), logo, área, título e barra cítrico.
    var logoW = Math.round(170 * k);
    var altCapa = Math.round((T.mm[1] - 2 * MARG - 2 - 14) * TW_MM); // folga para o cabeçalho/rodapé vazios da capa
    var mCapa = Math.round(900 * k);
    var corpoCapa = (imgs.logo ? par(desenho('rIdLogo', logoW, Math.round(logoW * imgs.logo.h / imgs.logo.w), 'logo'), { depois: 0, linha: 240, jc: 'left' }) : '') +
      par('', { antes: Math.round(altCapa * 0.27), depois: 0 }) +
      par(run(f.area, { b: true, caps: true, sz: S(10.5), esp: 30, cor: hex(c.citrico) }), { depois: 200, linha: 260, jc: 'left' }) +
      par(run(f.titulo, el ? { face: SLAB, b: true, sz: S(30), cor: 'FFFFFF' } : { b: true, caps: true, sz: S(32), cor: 'FFFFFF' }), { depois: 300, linha: 240, jc: 'left' }) +
      par('', { borda: [36, hex(c.citrico)], dir: Math.max(0, LARG - 2 * mCapa - Math.round(84 * k * px2tw)), depois: 0, linha: 240, jc: 'left' }) +
      par('', { antes: Math.round(altCapa * 0.18), depois: 0 }) +
      par(run('Versão ' + f.versao + ' · ' + f.classificacao, { sz: S(9.5), cor: 'E6F0EC' }), { depois: 0, linha: 300, jc: 'left' }) +
      par(run('Unimed Uberlândia', { b: true, sz: S(9.5), cor: 'FFFFFF' }), { depois: 0, linha: 300, jc: 'left' }) +
      (el && imgs.mosaico ? par('', { antes: 400, depois: 0 }) + par(desenho('rIdMosaico', Math.round((LARG - 2 * mCapa) / px2tw), Math.round((LARG - 2 * mCapa) / px2tw * imgs.mosaico.h / imgs.mosaico.w), 'mosaico-capa'), { depois: 0, linha: 240, jc: 'left' }) : '');
    // Quebra de página como "quebra antes" num parágrafo mínimo: não cria página em branco se a capa encher a folha.
    var capa = tabela([LARG], linha(celula(LARG, corpoCapa, { fundo: hex(c.verdeEscuro), mar: [mCapa, mCapa] }), { altura: altCapa, regra: 'atLeast' })) +
      '<w:p><w:pPr><w:pageBreakBefore/><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>';

    // Imagens do computador: entram como arquivos do Word (com os cantos já gravados no recorte).
    var figs = [];
    async function bytes(src) { var r = await fetch(src); return r.arrayBuffer(); }
    for (var q = 0; q < (plano.figuras || []).length; q++) {
      var fg = plano.figuras[q];
      try { figs.push({ f: fg, dados: await bytes(fg.src || fg.arquivo), rid: 'rIdFig' + (q + 1), arq: 'fig' + (q + 1) + '.jpg' }); } catch (e) { /* segue sem */ }
    }

    var BULLET = 1, BULLET_BOX = 2;
    var tx = { sz: S(11.5) };
    // Corpo.
    var corpo = plano.blocos.map(function (b) {
      if (b.tipo === 'imagem') {
        var it = figs.filter(function (qq) { return qq.f === b.figura; })[0];
        if (!it) return '';
        return par(desenho(it.rid, b.figura.w, b.figura.h, 'imagem' + it.rid), { depois: 240, linha: 240, jc: 'center' });
      }
      if (b.tipo === 'secao') {
        if (el && !b.sub) {
          var nn = /^\d$/.test(b.numero) ? '0' + b.numero : b.numero;
          var cIco = Math.round(48 * k * px2tw);
          return respiro(200) + tabela([LARG - cIco, cIco], linha(
            celula(LARG - cIco, par(run(nn, { b: true, sz: S(34), cor: hex(c.institucional) }), { depois: 0, linha: 240, jc: 'left', keep: true }), { v: 'bottom' }) +
            celula(cIco, par(b.icone ? icoRun(b.icone, c.verdeEscuro, Math.round(28 * k)) : '', { depois: 0, linha: 240, jc: 'center', keep: true }), { fundo: b.icone ? hex(c.apoioVerde) : null, v: 'center', mar: [60, 0] }))) +
            par(run(b.titulo, { face: SLAB, b: true, sz: S(21), cor: hex(c.verdeEscuro) }), { antes: 120, depois: 120, linha: 260, jc: 'left', keep: true }) +
            par('', { dir: Math.max(0, LARG - Math.round(56 * k * px2tw)), borda: [24, hex(c.citrico)], depois: 120, linha: 160, jc: 'left', keep: true });
        }
        if (el) {
          return respiro() + par((b.icone ? icoRun(b.icone, c.institucional, Math.round(18 * k)) + run('  ') : '') + run(b.titulo, { b: true, sz: S(13.5), cor: hex(c.verdeEscuro) }), { antes: 120, depois: 100, linha: 260, jc: 'left', keep: true });
        }
        var lado = b.sub ? 820 : 680, cIc = b.icone && !b.sub ? 620 : 0;
        return respiro(120) + tabela([lado, 180, LARG - lado - 180 - cIc].concat(cIc ? [cIc] : []), linha(
          celula(lado, par(run(b.numero, { b: true, sz: b.sub ? S(9) : S(12), cor: b.sub ? hex(c.verdeEscuro) : 'FFFFFF' }), { depois: 0, linha: 240, jc: 'center' }), { fundo: hex(b.sub ? c.apoioVerde : c.institucional), v: 'center', mar: [80, 40] }) +
          celula(180, par('', { depois: 0 })) +
          celula(LARG - lado - 180 - cIc, par(run(b.titulo, { b: true, sz: b.sub ? S(13) : S(16.5), cor: hex(c.verdeEscuro) }), { depois: 0, linha: 260, jc: 'left', keep: true }), { v: 'center' }) +
          (cIc ? celula(cIc, par(icoRun(b.icone, c.verdeEscuro, Math.round(20 * k)), { depois: 0, linha: 240, jc: 'right' }), { v: 'center' }) : '')
        )) + par('', { depois: 0, linha: 160, keep: true });
      }
      if (b.tipo === 'lista') {
        return b.itens.map(function (i) { return par(runsRicos(i, tx), { lista: BULLET, depois: 100 }); }).join('');
      }
      if (b.tipo === 'box') {
        var fundo = hex(corBox(plano, marca, b.cor));
        var partes = b.partes && b.partes.length ? b.partes : [{ tipo: 'paragrafo', texto: b.texto }];
        var miolo = partes.map(function (pt, ix) {
          var ult = ix === partes.length - 1;
          if (pt.tipo === 'lista') return pt.itens.map(function (i, j) { return par(runsRicos(i, { sz: S(10.5) }), { lista: BULLET_BOX, depois: ult && j === pt.itens.length - 1 ? 0 : 80, linha: 340 }); }).join('');
          var m = ix === 0 ? /^([^:]{2,60}):\s+([\s\S]+)$/.exec(pt.texto) : null;
          var conteudo = m ? run(M.semMarcas(m[1]) + ': ', { b: true, sz: S(10.5), cor: hex(c.verdeEscuro) }) + runsRicos(m[2], { sz: S(10.5) }) : runsRicos(pt.texto, { sz: S(10.5) });
          return par(conteudo, { depois: ult ? 0 : 120, linha: 340 });
        }).join('');
        return tabela([LARG], linha(celula(LARG, miolo, { fundo: fundo, mar: [200, 280] }))) + respiro(200);
      }
      if (b.tipo === 'aviso') {
        var t = TINT[b.nivel] || TINT.info, cI = Math.round(44 * k * px2tw);
        return tabela([cI, LARG - cI], linha(
          celula(cI, par(icoRun(b.icone, t[1], Math.round(20 * k)), { depois: 0, linha: 240, jc: 'center' }), { fundo: hex(t[0]), mar: [180, 80], v: 'top' }) +
          celula(LARG - cI, par(runsRicos(b.texto, { sz: S(10.5) }), { depois: 0, linha: 340 }), { fundo: hex(t[0]), mar: [180, 200] }))) + respiro(200);
      }
      if (b.tipo === 'frase') {
        return par('', { dir: Math.max(0, LARG - Math.round(40 * k * px2tw)), borda: [36, hex(c.citrico)], antes: 160, depois: 120, linha: 160, jc: 'left', keep: true }) +
          par(runsRicos(b.texto, { face: SLAB, b: true, sz: S(15.5), cor: hex(c.verdeEscuro) }), { depois: 280, linha: 320, jc: 'left' });
      }
      if (b.tipo === 'cartoes') {
        var gap = 160, cw = Math.floor((LARG - gap) / 2), linhas = '';
        for (var j = 0; j < b.itens.length; j += 2) {
          var celC = function (idx) {
            if (idx >= b.itens.length) return celula(cw, par('', { depois: 0 }));
            return celula(cw, par(icoRun(b.icones[idx] || 'check', c.institucional, Math.round(16 * k)) + run('  ') + runsRicos(b.itens[idx], { sz: S(10.5) }), { depois: 0, linha: 320, jc: 'left' }),
              { borda: [hex(c.apoioVerde), 'single', 8], mar: [160, 180] });
          };
          linhas += linha(celC(j) + celula(gap, par('', { depois: 0 })) + celC(j + 1));
          if (j + 2 < b.itens.length) linhas += linha(celula(cw, par('', { depois: 0, linha: 120 })) + celula(gap, par('', { depois: 0, linha: 120 })) + celula(cw, par('', { depois: 0, linha: 120 })));
        }
        return tabela([cw, gap, cw], linhas) + respiro(200);
      }
      if (b.tipo === 'espaco') {
        return tabela([LARG], linha(celula(LARG,
          par(icoRun('imagem', c.institucional, Math.round(30 * k)), { depois: 80, linha: 240, jc: 'center' }) +
          par(run('Espaço para imagem ou ilustração', { b: true, sz: S(10), cor: hex(c.verdeEscuro) }), { depois: 40, linha: 260, jc: 'center' }) +
          par(run('Sugestão: algo que mostre "' + b.sugestao + '"', { sz: S(8.5), cor: hex(c.textoSuave) }), { depois: 0, linha: 260, jc: 'center' }),
          { fundo: 'F4FAF7', borda: [hex(c.apoioVerde), 'dashed', 12], v: 'center', mar: [200, 200] }), { altura: Math.round(210 * k * px2tw) })) + respiro(200);
      }
      return par(runsRicos(b.texto, tx), {});
    }).join('');

    var sect = '<w:sectPr><w:headerReference w:type="default" r:id="rIdH1"/><w:headerReference w:type="first" r:id="rIdH2"/>' +
      '<w:footerReference w:type="default" r:id="rIdF1"/><w:footerReference w:type="first" r:id="rIdF2"/>' +
      '<w:pgSz w:w="' + Math.round(T.mm[0] * TW_MM) + '" w:h="' + Math.round(T.mm[1] * TW_MM) + '"/><w:pgMar w:top="' + Math.round(MARG * TW_MM) + '" w:right="' + Math.round(MARG * TW_MM) + '" w:bottom="' + Math.round((MARG + 2) * TW_MM) + '" w:left="' + Math.round(MARG * TW_MM) + '" w:header="' + Math.round(MARG * 0.62 * TW_MM) + '" w:footer="' + Math.round(MARG * 0.5 * TW_MM) + '" w:gutter="0"/><w:titlePg/></w:sectPr>';
    if (!el && plano.fichaSoPrimeira && plano.comTabela !== false) corpo = ficha + par('', { depois: 240, linha: 240 }) + corpo;
    var documento = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS + '><w:body>' + capa + corpo + sect + '</w:body></w:document>';

    var estilos = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="' + FONTE + '" w:hAnsi="' + FONTE + '" w:cs="' + FONTE + '" w:eastAsia="' + FONTE + '"/><w:color w:val="' + hex(c.texto) + '"/><w:sz w:val="' + S(12) + '"/><w:szCs w:val="' + S(12) + '"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault>' +
      '<w:pPrDefault><w:pPr><w:spacing w:after="200" w:line="396" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
      '<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>' +
      '<w:style w:type="numbering" w:default="1" w:styleId="NoList"><w:name w:val="No List"/></w:style></w:styles>';
    // Marcadores de lista de verdade (quadradinho verde), que o Word Online mantém.
    function nivel(cor) {
      return '<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="■"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="400" w:hanging="320"/></w:pPr>' +
        '<w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:color w:val="' + cor + '"/><w:sz w:val="' + S(7) + '"/></w:rPr></w:lvl>';
    }
    var numeracao = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/>' + nivel(hex(c.institucional)) + '</w:abstractNum>' +
      '<w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="singleLevel"/>' + nivel(hex(c.verdeEscuro)) + '</w:abstractNum>' +
      '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>';
    // Compatibilidade atual (sem "modo de compatibilidade" no Word/Word Online) e idioma pt-BR.
    var ajustes = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:zoom w:percent="100"/><w:defaultTabStop w:val="708"/><w:characterSpacingControl w:val="doNotCompress"/>' +
      '<w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/>' +
      '<w:compatSetting w:name="overrideTableStyleFontSizeAndJustification" w:uri="http://schemas.microsoft.com/office/word" w:val="1"/>' +
      '<w:compatSetting w:name="enableOpenTypeFeatures" w:uri="http://schemas.microsoft.com/office/word" w:val="1"/>' +
      '<w:compatSetting w:name="doNotFlipMirrorIndents" w:uri="http://schemas.microsoft.com/office/word" w:val="1"/></w:compat>' +
      '<w:themeFontLang w:val="pt-BR"/></w:settings>';
    // Fontes da marca com substituta declarada: sem a Unimed instalada (Word Online), cai na Arial, não numa serifada.
    var tabelaFontes = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:fonts xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      [FONTE, SLAB].map(function (nm) { return '<w:font w:name="' + nm + '"><w:altName w:val="Arial"/><w:charset w:val="00"/><w:family w:val="swiss"/><w:pitch w:val="variable"/></w:font>'; }).join('') +
      '<w:font w:name="Arial"><w:panose1 w:val="020B0604020202020204"/><w:charset w:val="00"/><w:family w:val="swiss"/><w:pitch w:val="variable"/></w:font></w:fonts>';

    var relsImg = function (lista) {
      return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + lista.join('') + '</Relationships>';
    };
    var IMG_T = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image';
    var OD = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
    zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>' +
      '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>' +
      '<Override PartName="/word/fontTable.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.fontTable+xml"/>' +
      '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' +
      '<Override PartName="/word/header2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' +
      '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' +
      '<Override PartName="/word/footer2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>');
    zip.file('_rels/.rels', relsImg([
      '<Relationship Id="rId1" Type="' + OD + 'officeDocument" Target="word/document.xml"/>',
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>']));
    zip.file('docProps/core.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
      '<dc:title>' + x(f.titulo) + '</dc:title><dc:creator>Unimed Uberlândia</dc:creator><cp:keywords>' + x(opcoes.codigo || '') + '</cp:keywords><dc:description>' + (el ? 'Cartilha elaborada' : 'Documento interno') + ' · Estúdio de Peças</dc:description></cp:coreProperties>');
    var relDoc = [
      '<Relationship Id="rIdEstilos" Type="' + OD + 'styles" Target="styles.xml"/>',
      '<Relationship Id="rIdNum" Type="' + OD + 'numbering" Target="numbering.xml"/>',
      '<Relationship Id="rIdAjustes" Type="' + OD + 'settings" Target="settings.xml"/>',
      '<Relationship Id="rIdFontes" Type="' + OD + 'fontTable" Target="fontTable.xml"/>',
      '<Relationship Id="rIdH1" Type="' + OD + 'header" Target="header1.xml"/>',
      '<Relationship Id="rIdH2" Type="' + OD + 'header" Target="header2.xml"/>',
      '<Relationship Id="rIdF1" Type="' + OD + 'footer" Target="footer1.xml"/>',
      '<Relationship Id="rIdF2" Type="' + OD + 'footer" Target="footer2.xml"/>'];
    if (imgs.logo) { zip.file('word/media/logo.png', imgs.logo.dados); relDoc.push('<Relationship Id="rIdLogo" Type="' + IMG_T + '" Target="media/logo.png"/>'); }
    if (imgs.mosaico) { zip.file('word/media/mosaico.png', imgs.mosaico.dados); relDoc.push('<Relationship Id="rIdMosaico" Type="' + IMG_T + '" Target="media/mosaico.png"/>'); }
    figs.forEach(function (qq) { zip.file('word/media/' + qq.arq, qq.dados); relDoc.push('<Relationship Id="' + qq.rid + '" Type="' + IMG_T + '" Target="media/' + qq.arq + '"/>'); });
    Object.keys(icones).forEach(function (kk) { var qq = icones[kk]; if (!qq) return; zip.file('word/media/' + qq.arq, qq.dados); relDoc.push('<Relationship Id="' + qq.rid + '" Type="' + IMG_T + '" Target="media/' + qq.arq + '"/>'); });
    zip.file('word/_rels/document.xml.rels', relsImg(relDoc));
    if (imgs.formas) {
      zip.file('word/media/formas.png', imgs.formas.dados);
      zip.file('word/_rels/header1.xml.rels', relsImg(['<Relationship Id="rIdFormas" Type="' + IMG_T + '" Target="media/formas.png"/>']));
    }
    zip.file('word/document.xml', documento);
    zip.file('word/styles.xml', estilos);
    zip.file('word/numbering.xml', numeracao);
    zip.file('word/settings.xml', ajustes);
    zip.file('word/fontTable.xml', tabelaFontes);
    zip.file('word/header1.xml', header1);
    zip.file('word/header2.xml', header2);
    zip.file('word/footer1.xml', footer1);
    zip.file('word/footer2.xml', footer2);
    // Sem entradas de pasta no .zip: o Word Online/SharePoint recusa abrir ou coeditar arquivos com elas.
    Object.keys(zip.files).forEach(function (nm) { if (zip.files[nm].dir) delete zip.files[nm]; });
    return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  raiz.UnimedModelos = raiz.UnimedModelos || {};
  function formaImagem() { return { raio: [14, 14, 0, 14], fundo: '#ffffff' }; }
  raiz.UnimedModelos.cartilha = { render: render, decidir: decidir, docx: docx, formaImagem: formaImagem, TAMANHOS: TAMANHOS };
})(window);
