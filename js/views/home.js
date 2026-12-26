(function () {
  'use strict';

  function quickLink(item) {
    return (
      '<a class="square square--link" href="#/search?q=' + encodeURIComponent(item.query) + '">' +
      '<span class="square__title">' + window.US.ui.esc(item.title) + '</span>' +
      '<span class="square__meta">Смотреть предложения</span>' +
      '</a>'
    );
  }

  function smartHtml() {
    return (
      '<section class="smart">' +
      '<h1 class="smart__title">Опишите, что нужно купить</h1>' +
      '<p class="smart__lead">Подберём модели, сравним характеристики и покажем, где выгоднее</p>' +
      '<form class="smart__form" data-smart-form role="search">' +
      '<input class="smart__input" type="search" name="q" autocomplete="off" ' +
      'placeholder="Например: наушники с шумоподавлением до 15 000 рублей" ' +
      'aria-label="Запрос для умного поиска">' +
      '<button class="smart__submit" type="submit">Спросить</button>' +
      '</form>' +
      '<div class="smart__hints">' +
      '<button type="button" class="smart__hint" data-hint="наушники для музыки до 15000 рублей">наушники до 15 000</button>' +
      '<button type="button" class="smart__hint" data-hint="смартфон с хорошей камерой до 40000 рублей">смартфон с камерой</button>' +
      '<button type="button" class="smart__hint" data-hint="ноутбук для учёбы до 60000 рублей">ноутбук для учёбы</button>' +
      '<button type="button" class="smart__hint" data-hint="кроссовки для бега до 8000 рублей">кроссовки для бега</button>' +
      '</div>' +
      '</section>'
    );
  }

  function bindSmart(container) {
    var form = container.querySelector('[data-smart-form]');
    if (!form) return;

    function go(query) {
      var value = (query || '').trim();
      if (value.length < 2) return;
      window.US.router.navigate('/chat', new URLSearchParams({ q: value }));
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      go(form.querySelector('.smart__input').value);
    });

    container.querySelectorAll('[data-hint]').forEach(function (button) {
      button.addEventListener('click', function () {
        go(button.getAttribute('data-hint'));
      });
    });
  }

  // товар из API → объект, который понимает карточка
  function toCardView(product) {
    return {
      product: {
        id: product.id,
        title: product.title,
        brand: '',
        specs: [],
        rating: product.rating,
        category: null,
      },
      image: product.image || '',
      minPrice: product.minPrice,
      offerCount: (product.offers || []).length,
      bestOffer: null,
      fastestDelivery: null,
      score: 0,
    };
  }

  // берём товары подороже: там техника с фотографиями, а не мелочёвка
  var IMAGE_URL = function (url) {
    return window.US.api.base + '/image?url=' + encodeURIComponent(url);
  };

  // показываем только те карточки, чьи фото реально открылись
  function pickWithPhotos(candidates, limit) {
    return new Promise(function (resolve) {
      if (!candidates.length) {
        resolve([]);
        return;
      }

      var results = new Array(candidates.length);
      var done = 0;
      var finished = false;

      function finish() {
        if (finished) return;
        finished = true;
        var picked = [];
        for (var i = 0; i < results.length && picked.length < limit; i += 1) {
          if (results[i]) picked.push(results[i]);
        }
        resolve(picked);
      }

      candidates.forEach(function (product, index) {
        var probe = new Image();
        probe.onload = function () {
          if (probe.naturalWidth > 0) results[index] = product;
          done += 1;
          if (done >= candidates.length) finish();
        };
        probe.onerror = function () {
          done += 1;
          if (done >= candidates.length) finish();
        };
        probe.src = IMAGE_URL(product.image);
      });

      setTimeout(finish, 9000);
    });
  }

  function loadProducts() {
    var grid = document.querySelector('[data-home-grid]');
    if (!grid || !window.US.api) return;

    Promise.all([
      window.US.api.catalog(14, 50),
      window.US.api.catalog(13, 50),
      window.US.api.catalog(11, 50),
      window.US.api.catalog(8, 50),
      window.US.api.catalog(5, 50),
    ])
      .then(function (pages) {
        var all = [];
        pages.forEach(function (page) {
          (page.items || []).forEach(function (item) { all.push(item); });
        });

        var used = {};
        var usedTitles = {};

        var candidates = all
          .filter(function (product) {
            if (!product.image) return false;
            if (/default_image|placeholder|noimage|no-image|stub/i.test(product.image)) return false;
            var title = (product.title || '').trim();
            if (title.length < 12) return false;
            if (/ед осталось/i.test(title)) return false;
            if (!/[а-яa-z]{3}/i.test(title)) return false;
            if (used[product.image]) return false;
            // одна модель — одна карточка
            var modelKey = title.toLowerCase().split(' ').slice(0, 2).join(' ');
            if (usedTitles[modelKey]) return false;
            used[product.image] = true;
            usedTitles[modelKey] = true;
            return true;
          })
          .sort(function (a, b) { return (b.minPrice || 0) - (a.minPrice || 0); })
          .slice(0, 24);

        return pickWithPhotos(candidates, 4);
      })
      .then(function (items) {
        if (!items.length) {
          grid.parentElement.innerHTML = '<p class="card__meta">Товары скоро появятся.</p>';
          return;
        }
        // ровно четыре колонки
        grid.style.gridTemplateColumns = 'repeat(' + items.length + ', minmax(0, 1fr))';
        window.US.live.set(items);
        grid.innerHTML = items.map(function (product) {
          return window.US.ui.productCard(toCardView(product), { live: true });
        }).join('');
      })
      .catch(function () {
        if (!grid.isConnected) return;
        grid.closest('section').querySelector('h2').textContent = 'Примеры товаров';
        grid.innerHTML = window.US.products.buildProductViews(window.US.data.CATALOG.slice(0, 4))
          .map(function (view) { return window.US.ui.productCard(view); }).join('');
      });
  }

  function render() {
    var data = window.US.data;

    window.US.layout.main().innerHTML =
      '<div class="page container">' +
      smartHtml() +
      '<section class="block">' +
      '<div class="block__head">' +
      '<h2 class="block__title">Товары из магазинов</h2>' +
      '<a class="block__link" href="#/search">Смотреть все</a>' +
      '</div>' +
      '<div class="grid grid--narrow" data-home-grid>' + window.US.ui.skeletons(8) + '</div>' +
      '</section>' +
      '<section class="block">' +
      '<div class="block__head"><h2 class="block__title">Быстрый переход</h2></div>' +
      '<div class="squares squares--four">' +
      data.QUICK_LINKS.map(quickLink).join('') +
      '</div>' +
      '</section>' +
      '</div>';

    bindSmart(window.US.layout.main());
    loadProducts();
    document.title = 'Умный Шопинг — поиск и сравнение товаров';
    window.scrollTo(0, 0);
  }

  window.US = window.US || {};
  window.US.views = window.US.views || {};
  window.US.views.home = {
    render: render,
    onParams: function (params) {
      var id = params.get('product');
      if (id) window.US.modal.open(id);
      else window.US.modal.close();
    },
    destroy: function () {
      window.US.modal.close();
    },
  };
})();
