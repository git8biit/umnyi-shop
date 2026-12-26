(function () {
  'use strict';

  var mainEl = null;

  function headerHtml() {
    var heartIcon =
      '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor"' +
      ' stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M12 20s-7-4.35-7-9a4 4 0 0 1 7-2.65A4 4 0 0 1 19 11c0 4.65-7 9-7 9Z"/></svg>';
    var cartIcon =
      '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor"' +
      ' stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.5a2 2 0 0 0 2-1.55L20 8H6"/>' +
      '<circle cx="9.5" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/></svg>';
    var userIcon =
      '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor"' +
      ' stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="12" cy="8" r="3.4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>';

    return (
      '<header class="header">' +
      '<div class="header__bar"><div class="header__card">' +
      '<div class="header__top container">' +
      '<a class="logo" href="#/">Умный Шопинг</a>' +
      '<form class="search" role="search" data-search-form>' +
      '<button class="search__button" type="submit" aria-label="Найти">' +
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"' +
      ' stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/>' +
      '<path d="m16 16 4 4"/></svg></button>' +
      '<input class="search__input" type="search" name="q" placeholder="Найти товар"' +
      ' aria-label="Поисковый запрос">' +
      '</form>' +
      '<nav class="header__actions" aria-label="Быстрые ссылки">' +
      '<a class="header__action" href="#/account/favorites" title="Избранное">' +
      heartIcon + '<span>Избранное</span>' +
      '<span class="header__badge" data-fav-count hidden>0</span></a>' +
      '<a class="header__action" href="#/cart" title="Корзина">' + cartIcon + '<span>Корзина</span></a>' +
      '<a class="header__action" href="#/account" title="Личный кабинет">' + userIcon +
      '<span>' + (window.US.data.CURRENT_USER ? 'Профиль' : 'Войти') + '</span></a>' +
      '</nav>' +
      '<button type="button" class="theme-toggle" data-theme-toggle aria-pressed="false"' +
      ' aria-label="Тема" title="Тема">' +
      '<svg class="theme-toggle__icon theme-toggle__icon--moon" viewBox="0 0 24 24" width="16" height="16"' +
      ' fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg>' +
      '<svg class="theme-toggle__icon theme-toggle__icon--sun" viewBox="0 0 24 24" width="16" height="16"' +
      ' fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">' +
      '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>' +
      '</button>' +
      '</div>' +
      '<nav class="header__nav container" aria-label="Основная навигация">' +
      '<a class="header__link" data-nav="/" href="#/">Главная</a>' +
      '<a class="header__link" data-nav="/search" href="#/search">Каталог</a>' +
      '<a class="header__link" data-nav="/compare" href="#/compare">Сравнить</a>' +
      '</nav>' +
      '</div></div>' +
      '</header>'
    );
  }

  function footerHtml() {
    return (
      '<footer class="footer">' +
      '<div class="footer__inner container">' +
      '<div class="footer__brand"><span class="footer__title">Умный Шопинг</span></div>' +
      '<nav class="footer__column" aria-label="Разделы">' +
      '<span class="footer__heading">Сервис</span>' +
      '<a href="#/">Главная</a>' +
      '<a href="#/search">Каталог</a>' +
      '<a href="#/account">Личный кабинет</a>' +
      '</nav>' +
      '<nav class="footer__column" aria-label="Личный кабинет">' +
      '<span class="footer__heading">Профиль</span>' +
      '<a href="#/account/favorites">Избранное</a>' +
      '<a href="#/account/preferences">Предпочтения</a>' +
      '<a href="#/account/history">История запросов</a>' +
      '</nav>' +
      '</div>' +
      '<div class="footer__bottom container">' +
      '<span>© ' + new Date().getFullYear() + ' «Умный Шопинг»</span>' +
      '<span>Версия 0.1.0</span>' +
      '</div>' +
      '</footer>'
    );
  }

  function bindHeader() {
    var form = document.querySelector('[data-search-form]');
    if (form) {
      form.addEventListener('submit', function (event) {
        event.preventDefault();
        var input = form.querySelector('.search__input');
        var value = (input.value || '').trim();
        var params = new URLSearchParams();
        if (value) params.set('q', value);
        window.US.router.navigate('/search', params);
      });
    }

    var themeButton = document.querySelector('[data-theme-toggle]');
    if (themeButton && window.US.theme) {
      themeButton.addEventListener('click', function () {
        window.US.theme.toggle();
      });
    }
  }

  function mount() {
    var app = document.getElementById('app');
    app.className = 'app';
    app.innerHTML = headerHtml() + '<main class="app__main" id="main"></main>' + footerHtml();
    mainEl = document.getElementById('main');
    bindHeader();
    if (window.US.theme) window.US.theme.init();
    // клики ловим на main: он не перерисовывается при смене страниц
    window.US.ui.bindCards(mainEl);
    window.US.store.notify();
    return mainEl;
  }

  function main() {
    return mainEl || document.getElementById('main');
  }

  function setActive(path) {
    var links = document.querySelectorAll('[data-nav]');
    for (var i = 0; i < links.length; i += 1) {
      var target = links[i].getAttribute('data-nav');
      var active = false;
      if (target === '/') active = path === '/';
      else if (target === '/search') active = path.indexOf('/search') === 0;
      else active = path === target;
      links[i].classList.toggle('header__link--active', active);
    }
  }

  window.US = window.US || {};
  window.US.layout = {
    mount: mount,
    main: main,
    setActive: setActive,
  };
})();
