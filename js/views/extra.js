(function () {
  'use strict';

  function emptyState(title, text, actionText, actionHref) {
    return (
      '<div class="page container">' +
      '<section class="panel">' +
      '<h1 class="panel__title">' + title + '</h1>' +
      '<p class="panel__lead">' + text + '</p>' +
      '<a class="button button--primary" href="' + actionHref + '">' + actionText + '</a>' +
      '</section>' +
      '</div>'
    );
  }

  function renderCart() {
    window.US.layout.main().innerHTML = emptyState(
      'Корзина',
      'Корзина пока пуста: сервис сравнивает предложения, а покупка происходит на сайте магазина. ' +
      'Отмечайте товары в избранном, чтобы вернуться к ним позже.',
      'Перейти в каталог',
      '#/search'
    );
    document.title = 'Корзина — Умный Шопинг';
    window.scrollTo(0, 0);
  }

  function renderCompare() {
    window.US.layout.main().innerHTML = emptyState(
      'Сравнение товаров',
      'Сравнение появится в следующей итерации: сейчас характеристики сравнивает умный поиск в чате. ' +
      'Спросите его, например: «сравни iPhone 17 и Vivo X300 Pro по камерам».',
      'Открыть умный поиск',
      '#/chat'
    );
    document.title = 'Сравнение — Умный Шопинг';
    window.scrollTo(0, 0);
  }

  window.US = window.US || {};
  window.US.views = window.US.views || {};
  window.US.views.cart = {
    render: renderCart,
    onParams: function () {},
    destroy: function () {},
  };
  window.US.views.compare = {
    render: renderCompare,
    onParams: function () {},
    destroy: function () {},
  };
})();
