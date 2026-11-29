/* L.LIMA: scripts do site (menu, animação ao rolar e formulário de contato) */
(function () {
  'use strict';

  /* ---------- Tema dia/noite (guardado só neste navegador, sem cookies) ---------- */
  var raiz = document.documentElement;
  var temaBotao = document.querySelector('.tema-botao');
  var marcaTema = function () {
    var escuro = raiz.getAttribute('data-tema') === 'escuro';
    if (temaBotao) {
      temaBotao.setAttribute('aria-label', escuro ? 'Ativar o tema claro' : 'Ativar o tema escuro');
      temaBotao.setAttribute('aria-pressed', String(escuro));
    }
    var cor = document.querySelector('meta[name="theme-color"]');
    if (cor) cor.setAttribute('content', escuro ? '#0a1527' : '#0A3A7A');
  };
  marcaTema();
  if (temaBotao) {
    temaBotao.addEventListener('click', function () {
      var novo = raiz.getAttribute('data-tema') === 'escuro' ? 'claro' : 'escuro';
      raiz.setAttribute('data-tema', novo);
      try { localStorage.setItem('tema', novo); } catch (e) {}
      marcaTema();
    });
  }

  /* ---------- Menu principal (celular) ---------- */
  var menuBotao = document.querySelector('.menu-botao');
  var menu = document.getElementById('menu-principal');
  function fecharMenu(devolverFoco) {
    if (!menu || !menuBotao) return;
    menu.classList.remove('aberto');
    menuBotao.setAttribute('aria-expanded', 'false');
    if (devolverFoco) menuBotao.focus();
  }
  if (menuBotao && menu) {
    menuBotao.addEventListener('click', function () {
      var aberto = menuBotao.getAttribute('aria-expanded') === 'true';
      menu.classList.toggle('aberto', !aberto);
      menuBotao.setAttribute('aria-expanded', String(!aberto));
    });
  }

  /* ---------- Submenu de Serviços ---------- */
  var subBotao = document.querySelector('.submenu-botao');
  var submenu = document.getElementById('submenu-servicos');
  function fecharSubmenu() {
    if (!subBotao || !submenu) return;
    submenu.classList.remove('aberto');
    subBotao.setAttribute('aria-expanded', 'false');
  }
  if (subBotao && submenu) {
    subBotao.addEventListener('click', function (e) {
      e.stopPropagation();
      var aberto = subBotao.getAttribute('aria-expanded') === 'true';
      submenu.classList.toggle('aberto', !aberto);
      subBotao.setAttribute('aria-expanded', String(!aberto));
    });
    document.addEventListener('click', function (e) {
      if (window.matchMedia('(min-width: 1080px)').matches && !e.target.closest('.menu__sub')) fecharSubmenu();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (submenu && submenu.classList.contains('aberto')) { fecharSubmenu(); subBotao.focus(); return; }
    if (menu && menu.classList.contains('aberto')) fecharMenu(true);
  });

  /* ---------- Animação sutil ao rolar ---------- */
  var itens = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('visivel'); obs.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -40px 0px', threshold: 0.05 });
    itens.forEach(function (el) { obs.observe(el); });
  } else {
    itens.forEach(function (el) { el.classList.add('visivel'); });
  }

  /* ---------- Simulador 3D: só carrega quando o visitante pede (página leve até o clique) ---------- */
  document.querySelectorAll('[data-sim]').forEach(function (box) {
    var botao = box.querySelector('.sim__play');
    if (!botao) return;
    var url = box.getAttribute('data-sim');
    var celular = window.matchMedia('(max-width: 900px), (pointer: coarse)').matches;
    var abre = function () {
      var f = document.createElement('iframe');
      f.src = url;
      f.title = 'Simulador 3D interativo do projeto';
      f.setAttribute('allow', 'fullscreen');
      box.appendChild(f);
      botao.remove();
      f.focus();
      return f;
    };
    var fecha = function () {
      var f = box.querySelector('iframe');
      if (f) f.remove();
      box.classList.remove('sim--cheia');
      if (!botao.parentNode) box.appendChild(botao);
      if (screen.orientation && screen.orientation.unlock) try { screen.orientation.unlock(); } catch (e) {}
    };
    botao.addEventListener('click', function () {
      if (!celular) { abre(); return; }
      // celular: tela cheia na horizontal quando o aparelho permite (Android); senão abre a página do simulador
      if (document.fullscreenEnabled && box.requestFullscreen) {
        box.classList.add('sim--cheia');
        abre();
        box.requestFullscreen({navigationUI: 'hide'}).then(function () {
          if (screen.orientation && screen.orientation.lock) return screen.orientation.lock('landscape').catch(function () {});
        }).catch(function () { window.location.href = url; });
      } else {
        window.location.href = url;
      }
    });
    document.addEventListener('fullscreenchange', function () {
      if (!document.fullscreenElement && box.classList.contains('sim--cheia')) fecha();
    });
    window.addEventListener('message', function (e) {
      if (e.origin !== window.location.origin || e.data !== 'sair-simulador') return;
      if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
      fecha();
    });
  });

  /* ---------- Contato: acrescenta o serviço à mensagem do WhatsApp (?servico=...) ---------- */
  var servico = new URLSearchParams(window.location.search).get('servico');
  if (servico && servico.length < 80) {
    var texto = 'Olá, Leonardo! Vim pelo site da L.LIMA e gostaria de solicitar um orçamento de ' + servico + '.';
    document.querySelectorAll('[data-whats-orcamento]').forEach(function (a) {
      a.href = 'https://wa.me/5511951360265?text=' + encodeURIComponent(texto);
    });
  }
})();
