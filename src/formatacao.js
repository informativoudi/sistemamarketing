/* ============================================================
   Barra de formatação · negrito, itálico e realce arredondado
   Trabalha sobre o campo de texto com marcas simples, que a prévia
   já mostra formatadas:  **negrito**   *itálico*   ==(cor)realce==
   Atalhos: Ctrl/Cmd + B (negrito) e Ctrl/Cmd + I (itálico).
   ============================================================ */
(function (raiz) {
  'use strict';

  function avisar(campo) { campo.dispatchEvent(new Event('input', { bubbles: true })); }

  function envolver(campo, antes, depois, exemplo) {
    var ini = campo.selectionStart, fim = campo.selectionEnd;
    var v = campo.value;
    var sel = v.slice(ini, fim);
    // Mantém espaços fora das marcas (" texto " → " **texto** ").
    var esq = sel.match(/^\s*/)[0], dir = sel.match(/\s*$/)[0];
    var miolo = sel.slice(esq.length, sel.length - dir.length);
    // Já formatado com a mesma marca: remove.
    if (miolo && miolo.indexOf(antes) === 0 && miolo.slice(-depois.length) === depois && miolo.length > antes.length + depois.length) {
      var limpo = miolo.slice(antes.length, miolo.length - depois.length);
      campo.value = v.slice(0, ini) + esq + limpo + dir + v.slice(fim);
      campo.setSelectionRange(ini + esq.length, ini + esq.length + limpo.length);
      avisar(campo); return;
    }
    var texto = miolo || exemplo;
    campo.value = v.slice(0, ini) + esq + antes + texto + depois + dir + v.slice(fim);
    var a = ini + esq.length + antes.length;
    campo.focus();
    campo.setSelectionRange(a, a + texto.length);
    avisar(campo);
  }

  /* ---------- Parágrafo em box: >>(cor) no começo do parágrafo ---------- */
  var BOX = /^>>(?:\(([a-z0-9-]+)\))?[ \t]*/i;
  function paragrafos(v, ini, fim) {
    // devolve [{a, b}] dos parágrafos (separados por linha em branco) tocados pela seleção
    var lista = [], re = /\n[ \t]*\n/g, a = 0, m;
    var cortes = [];
    while ((m = re.exec(v))) cortes.push([m.index, re.lastIndex]);
    cortes.push([v.length, v.length]);
    cortes.forEach(function (c) {
      var b = c[0];
      if (b >= ini && a <= Math.max(fim, ini) && v.slice(a, b).trim()) lista.push({ a: a, b: b });
      a = c[1];
    });
    return lista;
  }
  /* cor: id do realce; null alterna (tira se já for box, senão usa a cor padrão). */
  function aplicarBox(campo, cor, padrao) {
    var v = campo.value, ini = campo.selectionStart, fim = campo.selectionEnd;
    var ps = paragrafos(v, ini, fim);
    if (!ps.length) return false;
    var todosBox = ps.every(function (p) { return BOX.test(v.slice(p.a, p.b).replace(/^\s+/, '')); });
    for (var i = ps.length - 1; i >= 0; i--) {
      var p = ps[i];
      var trecho = v.slice(p.a, p.b);
      var esp = trecho.match(/^\s*/)[0];
      var miolo = trecho.slice(esp.length).replace(BOX, '');
      var novo = (cor == null && todosBox) ? miolo : '>>(' + (cor || padrao) + ') ' + miolo;
      v = v.slice(0, p.a) + esp + novo + v.slice(p.b);
    }
    campo.value = v;
    var fimSel = paragrafos(v, ps[0].a, ps[0].a)[0];
    campo.focus();
    var fimB = fimSel ? (ps.length > 1 ? paragrafos(v, ps[0].a, v.length).slice(0, ps.length).pop().b : fimSel.b) : 0;
    // No editor visual o cursor vai para o fim do box (digitar não apaga o parágrafo).
    if (fimSel) campo.setSelectionRange(campo._editorVisual ? fimB : fimSel.a, fimB);
    avisar(campo);
    return true;
  }
  /* A seleção cobre um parágrafo inteiro (ou mais)? Então o realce vira box. */
  function cobreParagrafo(campo) {
    var v = campo.value, ini = campo.selectionStart, fim = campo.selectionEnd;
    if (fim - ini < 2) return false;
    var ps = paragrafos(v, ini, fim);
    if (!ps.length) return false;
    var primeiro = ps[0], ultimo = ps[ps.length - 1];
    var inicioTexto = primeiro.a + v.slice(primeiro.a, primeiro.b).search(/\S/);
    var semMarca = v.slice(inicioTexto, primeiro.b).match(BOX);
    if (semMarca) inicioTexto += semMarca[0].length;
    var fimTexto = ultimo.a + v.slice(ultimo.a, ultimo.b).replace(/\s+$/, '').length;
    return ini <= inicioTexto && fim >= fimTexto;
  }

  function limpar(campo) {
    var ini = campo.selectionStart, fim = campo.selectionEnd;
    if (ini === fim) { ini = 0; fim = campo.value.length; }
    var trecho = campo.value.slice(ini, fim)
      .replace(/(^|\n)[ \t]*>>(?:\([a-z0-9-]+\))?[ \t]*/gi, '$1')
      .replace(/==\([a-z0-9-]+\)([\s\S]+?)==/gi, '$1').replace(/==([\s\S]+?)==/g, '$1').replace(/\^\^\([a-z0-9-]+\)([\s\S]+?)\^\^/gi, '$1')
      .replace(/\*\*([\s\S]+?)\*\*/g, '$1').replace(/(^|[^*\w])\*(?=\S)([^*\n]+?)\*(?!\*)/g, '$1$2');
    campo.value = campo.value.slice(0, ini) + trecho + campo.value.slice(fim);
    campo.setSelectionRange(ini, ini + trecho.length);
    avisar(campo);
  }

  /* Título de slide: ## (título) → # (divisória) → sem marca, no parágrafo do cursor */
  function alternarTitulo(campo) {
    var v = campo.value, ps = paragrafos(v, campo.selectionStart, campo.selectionEnd);
    if (!ps.length) return;
    var p = ps[0], t = v.slice(p.a, p.b), esp = t.match(/^\s*/)[0], miolo = t.slice(esp.length).replace(BOX, '');
    var m = /^(#{1,2})[ \t]+/.exec(miolo), novo;
    if (!m) novo = '## ' + miolo.replace(/\n/g, ' ');
    else if (m[1] === '##') novo = '# ' + miolo.slice(m[0].length);
    else novo = miolo.slice(m[0].length);
    campo.value = v.slice(0, p.a) + esp + novo + v.slice(p.b);
    var fim = p.a + esp.length + novo.length;
    campo.focus(); campo.setSelectionRange(fim, fim);
    avisar(campo);
  }
  /* Lista: põe ou tira "- " nas linhas dos parágrafos tocados */
  function alternarLista(campo) {
    var v = campo.value, ps = paragrafos(v, campo.selectionStart, campo.selectionEnd);
    if (!ps.length) return;
    var linhas = [];
    ps.forEach(function (p) { v.slice(p.a, p.b).split('\n').forEach(function (l) { if (l.trim()) linhas.push(l); }); });
    var todos = linhas.every(function (l) { return /^\s*(?:>>(?:\([a-z0-9-]+\))?\s*)?- /.test(l); });
    var fimSel = 0;
    for (var i = ps.length - 1; i >= 0; i--) {
      var p = ps[i];
      var novo = v.slice(p.a, p.b).split('\n').map(function (l) {
        if (!l.trim()) return l;
        var pre = (l.match(/^\s*(?:>>(?:\([a-z0-9-]+\))?\s*)?/) || [''])[0], resto = l.slice(pre.length);
        return pre + (todos ? resto.replace(/^- /, '') : (/^- /.test(resto) ? resto : '- ' + resto));
      }).join('\n');
      v = v.slice(0, p.a) + novo + v.slice(p.b);
      if (i === ps.length - 1) fimSel = p.a + novo.length;
    }
    campo.value = v;
    campo.focus(); campo.setSelectionRange(fimSel, fimSel);
    avisar(campo);
  }

  function botao(texto, titulo, classe, acao) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'fmt-btn ' + (classe || '');
    b.title = titulo;
    b.setAttribute('aria-label', titulo);
    b.innerHTML = texto;
    // mousedown evita que o campo perca a seleção antes do clique.
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });
    b.addEventListener('click', acao);
    return b;
  }

  /* realces: [{ id, nome, fundo, texto }] já com as cores resolvidas.
     modo 'completo': negrito, itálico, realce e box (texto corrido)
     modo 'simples': só negrito e itálico (ex.: subtítulo)
     modo 'realce': só o realce */
  /* Menu de cores (realce ou cor do texto): um botão que abre as amostras da paleta. */
  function menuCores(rotulo, titulo, cores, aoEscolher, classe) {
    var raizMenu = document.createElement('span');
    raizMenu.className = 'fmt-menu ' + (classe || '');
    var b = botao(rotulo + ' <span aria-hidden="true">▾</span>', titulo, 'fmt-abre', function () { abrir(pop.hidden); });
    b.setAttribute('aria-haspopup', 'true'); b.setAttribute('aria-expanded', 'false');
    var pop = document.createElement('span');
    pop.className = 'fmt-pop'; pop.hidden = true; pop.setAttribute('role', 'group'); pop.setAttribute('aria-label', titulo);
    cores.forEach(function (c) {
      var a = botao('<span>Aa</span>', c.nome, 'fmt-amostra', function () { abrir(false); aoEscolher(c); });
      a.style.background = c.fundo; a.style.color = c.texto;
      pop.appendChild(a);
    });
    function abrir(sim) {
      pop.hidden = !sim; b.setAttribute('aria-expanded', String(!!sim));
      if (sim) setTimeout(function () { document.addEventListener('mousedown', fora, true); document.addEventListener('keydown', esc, true); }, 0);
      else { document.removeEventListener('mousedown', fora, true); document.removeEventListener('keydown', esc, true); }
    }
    function fora(e) { if (!raizMenu.contains(e.target)) abrir(false); }
    function esc(e) { if (e.key === 'Escape') { abrir(false); b.focus(); } }
    raizMenu.appendChild(b); raizMenu.appendChild(pop);
    return raizMenu;
  }

  function barra(campo, realces, modo, extras) {
    extras = extras || {};
    var M = raiz.UnimedMotor || {};
    var paleta = (M.PALETA || []).map(function (c) { return { id: c.id, nome: c.nome, fundo: c.fundo, texto: c.texto }; });
    if (!realces || !realces.length) realces = paleta;
    var completo = modo !== 'realce';
    var comRealce = true; // realce em todos os campos (título e subtítulo também)
    var comBox = modo === 'completo' && campo.tagName === 'TEXTAREA';
    var padrao = (realces.filter(function (r) { return r.id === 'verde'; })[0] || realces[0] || {}).id;
    var caixa = document.createElement('div');
    caixa.className = 'fmt-barra';
    caixa.setAttribute('role', 'toolbar');
    caixa.setAttribute('aria-label', 'Formatação do texto');
    var sep = document.createElement('span'); sep.className = 'fmt-sep'; sep.setAttribute('aria-hidden', 'true');
    if (completo) {
      caixa.appendChild(botao('<b>B</b>', 'Negrito (Ctrl+B)', '', function () { envolver(campo, '**', '**', 'texto em negrito'); }));
      caixa.appendChild(botao('<i>I</i>', 'Itálico (Ctrl+I)', '', function () { envolver(campo, '*', '*', 'texto em itálico'); }));
      caixa.appendChild(sep);
    }
    if (comRealce) {
      caixa.appendChild(menuCores('<span class="fmt-ico-realce" aria-hidden="true"></span>Realce', 'Realce: fundo colorido no trecho selecionado' + (comBox ? ' (parágrafo inteiro selecionado vira box)' : ''), realces, function (r) {
        if (comBox && cobreParagrafo(campo)) aplicarBox(campo, r.id, padrao);
        else envolver(campo, '==(' + r.id + ')', '==', 'destaque');
      }, 'fmt-menu-realce'));
      caixa.appendChild(menuCores('<span class="fmt-ico-cor" aria-hidden="true">A</span>Cor', 'Cor do texto selecionado', paleta, function (c) {
        envolver(campo, '^^(' + c.id + ')', '^^', 'texto colorido');
      }, 'fmt-menu-cor'));
    }
    if (comBox) {
      caixa.appendChild(botao('<span class="fmt-box-ico" aria-hidden="true"></span>Box', 'Parágrafo em box: põe ou tira o box do parágrafo onde está o cursor', 'fmt-box', function () { aplicarBox(campo, null, padrao); }));
      caixa.appendChild(menuCores('Cor do box', 'Cor do box do parágrafo onde está o cursor', realces, function (r) { aplicarBox(campo, r.id, padrao, true); }, 'fmt-menu-box'));
    }
    if (extras.lista && campo.tagName === 'TEXTAREA') caixa.appendChild(botao('• Lista', 'Tópicos: põe ou tira o marcador das linhas do parágrafo', 'fmt-lista', function () { alternarLista(campo); }));
    if (extras.titulos && campo.tagName === 'TEXTAREA') caixa.appendChild(botao('Título', 'Título de slide → divisória → texto normal (no parágrafo do cursor)', 'fmt-titulo', function () { alternarTitulo(campo); }));
    var sep2 = sep.cloneNode(); caixa.appendChild(sep2);
    caixa.appendChild(botao('Limpar', 'Tirar a formatação do trecho selecionado', 'fmt-limpar', function () { limpar(campo); }));

    campo.addEventListener('keydown', function (e) {
      if (!completo || !(e.ctrlKey || e.metaKey) || e.altKey) return;
      var k = e.key.toLowerCase();
      if (k === 'b') { e.preventDefault(); envolver(campo, '**', '**', 'texto em negrito'); }
      if (k === 'i') { e.preventDefault(); envolver(campo, '*', '*', 'texto em itálico'); }
    });
    return caixa;
  }

  raiz.UnimedFormatacao = { barra: barra };
})(window);
