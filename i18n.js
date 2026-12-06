/* =============================================================
   SophIA — i18n.js
   - Guarda a escolha de idioma feita no seletor PT | EN.
   - Para quem ainda não escolheu e usa o navegador em outro
     idioma, mostra uma sugestão discreta da outra versão.
   Nunca redireciona automaticamente: quem decide é o visitante.
   ============================================================= */
(function () {
    'use strict';

    var CHAVE = 'starmind_idioma';
    var pagina = (document.documentElement.lang || 'pt-BR').toLowerCase().indexOf('en') === 0 ? 'en' : 'pt';

    function ler() { try { return localStorage.getItem(CHAVE); } catch (e) { return null; } }
    function gravar(v) { try { localStorage.setItem(CHAVE, v); } catch (e) { /* armazenamento indisponível */ } }
    function idiomaDe(a) { return (a.getAttribute('hreflang') || '').toLowerCase().indexOf('en') === 0 ? 'en' : 'pt'; }

    var links = document.querySelectorAll('[data-lang-switch] a[hreflang]');
    Array.prototype.forEach.call(links, function (a) {
        a.addEventListener('click', function () { gravar(idiomaDe(a)); });
    });

    if (ler()) return;

    var prefs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    var primeiro = String(prefs[0] || '').toLowerCase();
    if (!primeiro) return;
    var desejado = primeiro.indexOf('pt') === 0 ? 'pt' : 'en';
    if (desejado === pagina) return;

    var destino = null;
    Array.prototype.forEach.call(links, function (a) { if (idiomaDe(a) === desejado) destino = a.href; });
    if (!destino) return;

    var TXT = desejado === 'en'
        ? { msg: 'This page is also available in English.', ir: 'View in English →', fechar: 'Close', lang: 'en' }
        : { msg: 'Esta página também está disponível em português.', ir: 'Ver em português →', fechar: 'Fechar', lang: 'pt-BR' };

    var box = document.createElement('div');
    box.className = 'lang-suggest';
    box.setAttribute('role', 'status');
    box.setAttribute('lang', TXT.lang);

    var texto = document.createElement('p');
    texto.appendChild(document.createTextNode(TXT.msg));
    texto.appendChild(document.createElement('br'));
    var ir = document.createElement('a');
    ir.href = destino;
    ir.hreflang = TXT.lang;
    ir.textContent = TXT.ir;
    ir.addEventListener('click', function () { gravar(desejado); });
    texto.appendChild(ir);

    var fechar = document.createElement('button');
    fechar.type = 'button';
    fechar.setAttribute('aria-label', TXT.fechar);
    fechar.textContent = '×';
    fechar.addEventListener('click', function () { gravar(pagina); box.remove(); });

    box.appendChild(texto);
    box.appendChild(fechar);

    function mostrar() { document.body.appendChild(box); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mostrar);
    else mostrar();
})();
