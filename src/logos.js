/* ============================================================
   Logos para baixar · lista em config/logos.json
   Usado no Núcleo da Marca e na tela de criação. Cada logo baixa
   nos formatos que tiver (SVG, PNG…) e há um "Baixar todos" em .zip.
   ============================================================ */
(function (raiz) {
  'use strict';
  function el(tag, attrs, filhos) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'texto') n.textContent = attrs[k];
      else if (k.indexOf('on') === 0) n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) n.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    });
    (filhos || []).forEach(function (f) { if (f) n.appendChild(typeof f === 'string' ? document.createTextNode(f) : f); });
    return n;
  }
  function nomeArquivo(c) { return c.split('/').pop(); }
  function carregarZip() {
    if (raiz.JSZip) return Promise.resolve();
    return new Promise(function (ok, erro) {
      var s = document.createElement('script'); s.src = 'src/vendor/pptxgen.bundle.js'; // traz o JSZip junto
      s.onload = ok; s.onerror = function () { erro(new Error('não carregou o compactador')); };
      document.head.appendChild(s);
    });
  }
  async function baixarTodos(lista, status) {
    status.textContent = 'Preparando o .zip…';
    try {
      await carregarZip();
      var zip = new raiz.JSZip();
      for (var i = 0; i < lista.length; i++) {
        for (var j = 0; j < lista[i].arquivos.length; j++) {
          var c = lista[i].arquivos[j].caminho;
          var b = await fetch(c).then(function (r) { if (!r.ok) throw new Error(c); return r.blob(); });
          zip.file(nomeArquivo(c), b);
        }
      }
      var blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      var a = el('a', { href: URL.createObjectURL(blob), download: 'logos-unimed-uberlandia.zip' });
      document.body.appendChild(a); a.click(); a.remove();
      status.textContent = 'Pronto: logos-unimed-uberlandia.zip';
    } catch (e) { status.textContent = 'Não consegui montar o .zip (' + e.message + '). Baixe um por um.'; }
  }
  async function montar(alvo) {
    var cfg;
    try { cfg = await fetch('config/logos.json', { cache: 'no-store' }).then(function (r) { return r.json(); }); }
    catch (e) { alvo.appendChild(el('p', { 'class': 'alerta erro', texto: 'Não foi possível ler config/logos.json.' })); return; }
    var lista = cfg.logos || [];
    var status = el('p', { 'class': 'ajuda', role: 'status' });
    alvo.appendChild(el('div', { 'class': 'logos-baixar' }, lista.map(function (l) {
      return el('figure', { 'class': 'logo-baixar' }, [
        el('div', { 'class': 'logo-baixar-previa ' + (l.fundo === 'escuro' ? 'escuro' : 'claro') }, [el('img', { src: l.previa, alt: l.nome, loading: 'lazy' })]),
        el('figcaption', {}, [
          el('b', { texto: l.nome }),
          l.uso ? el('span', { texto: l.uso }) : null,
          el('span', { 'class': 'logo-baixar-links' }, l.arquivos.map(function (a) {
            return el('a', { 'class': 'btn-mini', href: a.caminho, download: nomeArquivo(a.caminho) }, [a.rotulo + ' ', el('span', { 'aria-hidden': 'true', texto: '↓' })]);
          }))
        ])
      ]);
    })));
    alvo.appendChild(el('div', { 'class': 'acoes' }, [
      el('button', { type: 'button', 'class': 'btn secundario', onclick: function () { baixarTodos(lista, status); } }, ['Baixar todos (.zip) ', el('span', { 'aria-hidden': 'true', texto: '↓' })])
    ]));
    alvo.appendChild(status);
  }
  raiz.UnimedLogos = { montar: montar };
})(window);
