(function () {
  'use strict';

  var current = null;
  var threadEl = null;

  function esc(value) {
    return window.US.ui.esc(value);
  }

  function api() {
    return window.US.api;
  }

  function chats() {
    return window.US.chats;
  }

  // ---------- история чатов слева ----------

  function formatDate(timestamp) {
    var date = new Date(timestamp || Date.now());
    var today = new Date();
    var sameDay = date.toDateString() === today.toDateString();
    if (sameDay) {
      return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  }

  function sidebarHtml() {
    var items = chats().list();
    var activeId = current ? current.id : '';

    if (!items.length) {
      return (
        '<aside class="chat-side">' +
        '<button type="button" class="chat-side__new" data-new-chat>Новый чат</button>' +
        '<p class="chat-side__empty">История появится после первого вопроса.</p>' +
        '</aside>'
      );
    }

    var list = items.map(function (chat) {
      return (
        '<div class="chat-side__item' + (chat.id === activeId ? ' is-active' : '') + '">' +
        '<a class="chat-side__link" href="#/chat?id=' + encodeURIComponent(chat.id) + '" ' +
        'data-chat-open="' + esc(chat.id) + '">' +
        '<span class="chat-side__title">' + esc(chat.title) + '</span>' +
        '<span class="chat-side__date">' + formatDate(chat.updatedAt) + '</span>' +
        '</a>' +
        '<button type="button" class="chat-side__remove" data-chat-remove="' + esc(chat.id) + '" ' +
        'aria-label="Удалить чат" title="Удалить">×</button>' +
        '</div>'
      );
    }).join('');

    return (
      '<aside class="chat-side">' +
      '<button type="button" class="chat-side__new" data-new-chat>Новый чат</button>' +
      '<div class="chat-side__list">' + list + '</div>' +
      '</aside>'
    );
  }

  function bindSidebar(root) {
    root.querySelectorAll('[data-new-chat]').forEach(function (button) {
      button.addEventListener('click', function () {
        current = null;
        window.US.router.navigate('/chat');
        render({ get: function () { return null; } });
      });
    });

    root.querySelectorAll('[data-chat-remove]').forEach(function (button) {
      button.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        var id = button.getAttribute('data-chat-remove');
        chats().remove(id);
        if (current && current.id === id) {
          current = null;
          window.US.router.navigate('/chat');
          render({ get: function () { return null; } });
        } else {
          refreshSidebar();
        }
      });
    });
  }

  function refreshSidebar() {
    var side = document.querySelector('.chat-side');
    if (!side) return;
    var wrapper = document.createElement('div');
    wrapper.innerHTML = sidebarHtml();
    side.replaceWith(wrapper.firstElementChild);
    bindSidebar(document);
  }

  // ---------- таблицы ответа ----------

  function specKeys(devices) {
    var keys = [];
    devices.forEach(function (device) {
      device.specs.forEach(function (spec) {
        if (keys.indexOf(spec.key) === -1) keys.push(spec.key);
      });
    });
    return keys;
  }

  function specValue(device, key) {
    for (var i = 0; i < device.specs.length; i += 1) {
      if (device.specs[i].key === key) return device.specs[i].value;
    }
    return '—';
  }

  function comparisonTable(devices, prices, offersState) {
    if (!devices.length) return '';
    var keys = specKeys(devices);
    var priceMap = prices || {};

    var head =
      '<thead><tr><th>Характеристика</th>' +
      devices.map(function (device) {
        return '<th>' + esc(device.name) + '</th>';
      }).join('') +
      '</tr></thead>';

    var prosRow =
      '<tr><th>Плюсы</th>' +
      devices.map(function (device) {
        var pros = device.pros || [];
        return '<td class="chat-table__pros">' +
          (pros.length ? esc(pros.join(' · ')) : '—') + '</td>';
      }).join('') +
      '</tr>';

    var rows = keys.map(function (key) {
      if (key === 'Цена' || key === 'цена') return '';
      return (
        '<tr><th>' + esc(key) + '</th>' +
        devices.map(function (device) {
          return '<td>' + esc(specValue(device, key)) + '</td>';
        }).join('') +
        '</tr>'
      );
    }).join('');

    var priceRow =
      '<tr class="chat-table__price-row"><th>Стоимость</th>' +
      devices.map(function (device) {
        var best = priceMap[device.name];
        if (best) {
          return '<td class="chat-table__price">от ' + window.US.format.price(best.price) +
            '<span class="chat-table__sub">' + esc(best.shop || '') + '</span></td>';
        }
        return '<td class="chat-table__price chat-table__price--empty">' +
          (offersState === 'done' ? 'не найдено' : 'ищем…') + '</td>';
      }).join('') +
      '</tr>';

    return (
      '<div class="chat__table-wrap">' +
      '<table class="chat-table">' + head +
      '<tbody>' + prosRow + rows + priceRow + '</tbody></table>' +
      '</div>'
    );
  }

  function fullSpecsHtml(devices) {
    var blocks = devices.map(function (device) {
      var groups = device.fullSpecs || [];
      if (!groups.length) {
        return '<section class="chat-full">' +
          '<h4 class="chat-full__title">' + esc(device.name) + '</h4>' +
          '<p class="chat__note">Полных характеристик для этой модели нет.</p>' +
          '</section>';
      }
      var sections = groups.map(function (group) {
        var rows = (group.items || []).map(function (item) {
          return '<tr><th>' + esc(item.key) + '</th><td>' + esc(item.value) + '</td></tr>';
        }).join('');
        return '<section class="chat-full__group">' +
          '<h5 class="chat-full__group-title">' + esc(group.group || '') + '</h5>' +
          '<div class="chat__table-wrap">' +
          '<table class="chat-table chat-full__table"><tbody>' + rows + '</tbody></table>' +
          '</div></section>';
      }).join('');
      return '<section class="chat-full">' +
        '<h4 class="chat-full__title">' + esc(device.name) + '</h4>' +
        sections + '</section>';
    }).join('');

    return '<div class="chat-full">' + blocks + '</div>' +
      '<p class="chat__note">Источник полных характеристик: nanoreview.info</p>';
  }

  function onThreadClick(event) {
    var tab = event.target.closest ? event.target.closest('[data-chat-tab]') : null;
    if (!tab) return;
    var wrap = tab.closest('.chat__message');
    if (!wrap) return;
    var name = tab.getAttribute('data-chat-tab');
    Array.prototype.forEach.call(wrap.querySelectorAll('[data-chat-tab]'), function (item) {
      var active = item.getAttribute('data-chat-tab') === name;
      item.classList.toggle('chat-tab--active', active);
      item.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    Array.prototype.forEach.call(wrap.querySelectorAll('[data-chat-panel]'), function (panel) {
      panel.hidden = panel.getAttribute('data-chat-panel') !== name;
    });
  }

  function offerRows(items) {
    return items.map(function (item) {
      var reviews = item.reviewsCount > 0
        ? (item.rating ? item.rating.toFixed(1) + ' · ' + item.reviewsCount : String(item.reviewsCount)) + ' отзывов'
        : 'нет отзывов';
      var link = item.productUrl
        ? '<a class="chat-table__link" href="' + esc(item.productUrl) + '" target="_blank" rel="noopener">Перейти</a>'
        : '—';

      return (
        '<tr>' +
        '<td>' + esc(item.shop) + '<span class="chat-table__sub">' + esc(reviews) + '</span></td>' +
        '<td class="chat-table__price">' + window.US.format.price(item.price) + '</td>' +
        '<td>' + link + '</td>' +
        '</tr>'
      );
    }).join('');
  }

  function modelTable(items) {
    return (
      '<div class="chat__table-wrap">' +
      '<table class="chat-table chat-table--offers">' +
      '<thead><tr><th>Магазин</th><th>Цена</th><th>Ссылка</th></tr></thead>' +
      '<tbody>' + offerRows(items) + '</tbody></table>' +
      '</div>'
    );
  }

  function offersHtml(result) {
    var groups = (result && result.groups) || [];

    if (groups.length) {
      var found = groups.filter(function (group) { return group.items.length > 0; });
      if (!found.length) {
        return '<p class="chat__note">По этим моделям в магазинах пока пусто. ' +
          'Попробуйте уточнить запрос или посмотрите каталог.</p>';
      }

      var blocks = found.map(function (group) {
        var cheapest = group.items[0];
        return (
          '<section class="chat__model">' +
          '<h4 class="chat__model-title">' + esc(group.model) +
          (cheapest ? '<span class="chat__model-price">от ' + window.US.format.price(cheapest.price) + '</span>' : '') +
          '</h4>' +
          modelTable(group.items.slice(0, 6)) +
          '</section>'
        );
      }).join('');

      var missing = groups.filter(function (group) { return group.items.length === 0; })
        .map(function (group) { return group.model; });

      return (
        '<div class="chat__offers">' +
        '<h3 class="chat__subtitle">Предложения магазинов</h3>' +
        '<p class="chat__note">Парсеры искали те модели, которые советует ассистент.</p>' +
        blocks +
        (missing.length
          ? '<p class="chat__note">Не нашлось: ' + esc(missing.join(', ')) + '</p>'
          : '') +
        (result.elapsed ? '<p class="chat__note">Обход магазинов занял ' + result.elapsed + ' с.</p>' : '') +
        '</div>'
      );
    }

    var products = (result && result.items) || [];
    if (!products.length) {
      return '<p class="chat__note">В магазинах пока ничего не нашлось. Попробуйте другой запрос.</p>';
    }

    var rows = [];
    products.forEach(function (product) {
      (product.offers || []).forEach(function (offer) {
        rows.push({
          shop: offer.shop,
          price: offer.price,
          productUrl: offer.productUrl,
          reviewsCount: offer.reviewsCount,
          rating: offer.rating,
        });
      });
    });
    rows.sort(function (a, b) { return (a.price || 0) - (b.price || 0); });

    return (
      '<div class="chat__offers">' +
      '<h3 class="chat__subtitle">Предложения магазинов</h3>' +
      '<p class="chat__note">Живые цены из парсеров, отсортированы по стоимости.</p>' +
      modelTable(rows.slice(0, 12)) +
      '</div>'
    );
  }

  function answerHtml(data, prices, offersState) {
    if (!data) return '';
    if (data.error) {
      if (!api().base) return '<p class="chat__note">' + esc(data.error) + '</p>';
      return '<p class="chat__error">' + esc(data.error) + '</p>' +
        '<p class="chat__note">Ниже — предложения магазинов, они не зависят от модели.</p>';
    }

    var parts = [];
    if (data.summary) parts.push('<p class="chat__summary">' + esc(data.summary) + '</p>');
    if (data.devices && data.devices.length) {
      var compareBlock = comparisonTable(data.devices, prices, offersState);
      if (data.verified) {
        compareBlock += '<p class="chat__note">Характеристики перепроверены моделью: явные ошибки исправлены.</p>';
      }
      var hasFull = data.devices.some(function (device) {
        return device.fullSpecs && device.fullSpecs.length;
      });
      if (hasFull) {
        parts.push(
          '<div class="chat-tabs" role="tablist">' +
          '<button type="button" role="tab" class="chat-tab chat-tab--active" data-chat-tab="compare" aria-selected="true">Сравнение</button>' +
          '<button type="button" role="tab" class="chat-tab" data-chat-tab="full" aria-selected="false">Все характеристики</button>' +
          '</div>' +
          '<div class="chat-tab-panel" data-chat-panel="compare">' + compareBlock + '</div>' +
          '<div class="chat-tab-panel" data-chat-panel="full" hidden>' + fullSpecsHtml(data.devices) + '</div>'
        );
      } else {
        parts.push(compareBlock);
      }
    }
    if (data.best) {
      parts.push(
        '<div class="chat__verdict">' +
        '<span class="chat__verdict-label">Что лучше</span>' +
        '<p class="chat__verdict-text">' + esc(data.best) + '</p>' +
        '</div>'
      );
    }
    if (data.where) {
      parts.push('<p class="chat__where"><strong>Где искать:</strong> ' + esc(data.where) + '</p>');
    }
    return parts.join('');
  }

  function loadingHtml() {
    return (
      '<div class="chat__loading">' +
      '<span class="chat__dots"><i></i><i></i><i></i></span>' +
      '<span class="chat__loading-text">Модель подбирает варианты и сравнивает характеристики…</span>' +
      '</div>' +
      '<p class="chat__status">Как только модели будут готовы, парсеры пойдут искать их в магазинах.</p>'
    );
  }

  // ---------- отрисовка диалога ----------

  function messageHtml(message) {
    if (message.role === 'user') {
      return (
        '<div class="chat__message chat__message--user">' +
        '<p class="chat__bubble">' + esc(message.text) + '</p>' +
        '</div>'
      );
    }

    var inner;
    if (message.state === 'interrupted') {
      inner = '<p class="chat__note">Ответ не сохранился: страница была закрыта до конца запроса. ' +
        'Задайте вопрос заново.</p>';
    } else if (message.state === 'loading' || !message.answer) {
      inner = loadingHtml();
    } else {
      inner = answerHtml(message.answer, message.prices, message.offersState);
      if (message.offers) {
        inner += offersHtml(message.offers);
      } else {
        inner += '<p class="chat__status">Ищем эти модели в магазинах — это занимает до минуты…</p>';
      }
    }

    return '<div class="chat__message chat__message--bot">' + inner + '</div>';
  }

  function renderThread() {
    if (!threadEl) return;
    if (!current || !current.messages.length) {
      threadEl.innerHTML =
        '<p class="chat__hint">Задайте вопрос — например, «смартфон с хорошей камерой до 40 000». ' +
        'Подберём модели, сравним характеристики и найдём цены в магазинах.</p>';
      return;
    }
    threadEl.innerHTML = current.messages.map(messageHtml).join('');
    threadEl.scrollTop = threadEl.scrollHeight;
  }

  function saveCurrent() {
    if (!current) return;
    chats().update(current.id, {
      messages: current.messages,
      title: current.title,
      updatedAt: Date.now(),
    });
  }

  function historyFor(messages) {
    var result = [];
    messages.forEach(function (message) {
      if (message.role === 'user') {
        result.push({ role: 'user', content: message.text });
      } else if (message.answer) {
        var text = [message.answer.summary, message.answer.best].filter(Boolean).join(' ');
        if (text) result.push({ role: 'assistant', content: text.slice(0, 900) });
      }
    });
    return result.slice(-6);
  }


  // чат открыт из истории: незавершённые ответы помечаем, предложения догружаем
  function prepareLoaded() {
    if (!current || !current.messages) return;
    var changed = false;
    current.messages.forEach(function (message) {
      if (message.role !== 'assistant') return;
      if (message.state === 'loading' && !message.answer) {
        message.state = 'interrupted';
        changed = true;
      }
    });
    if (changed) saveCurrent();
  }

  function resumeOffers() {
    if (!current || !current.messages) return;

    for (var i = current.messages.length - 1; i >= 0; i -= 1) {
      var message = current.messages[i];
      if (message.role !== 'assistant' || !message.answer || message.offers) continue;
      if (message.answer.error || !(message.answer.devices || []).length) return;

      message.state = 'answered';
      renderThread();

      var names = message.answer.devices.map(function (device) { return device.name; }).filter(Boolean).slice(0, 3);
      api().offers(names).catch(function () { return { groups: [] }; }).then(function (result) {
        message.offers = result;
        message.state = 'done';
        renderThread();
        saveCurrent();
        refreshSidebar();
      });
      return;
    }
  }

  function ensureChat(query) {
    if (current) return current;
    current = chats().create(query);
    // адрес меняем напрямую: перезагрузка страницы оставила бы диалог без ответа
    var hash = '#/chat?id=' + encodeURIComponent(current.id);
    window.history.replaceState(null, '', window.location.pathname + window.location.search + hash);
    refreshSidebar();
    return current;
  }

  function ask(query) {
    if (!threadEl) return;
    var chat = ensureChat(query);

    current.messages.push({ role: 'user', text: query });
    var bot = { role: 'assistant', state: 'loading', answer: null, offers: null };
    current.messages.push(bot);
    var position = current.messages.length - 1;
    function saveReply() {
      var target = current && current.id === chat.id ? current : chats().get(chat.id);
      if (!target || !target.messages[position]) return false;
      target.messages[position] = bot;
      chats().update(target.id, { messages: target.messages });
      if (target === current) renderThread();
      refreshSidebar();
      return true;
    }
    renderThread();
    saveCurrent();
    refreshSidebar();

    var history = historyFor(current.messages.slice(0, -2));
    var smartPromise = api().smartQuery(query)
      .catch(function () { return { query: query }; })
      .then(function (short) {
        return api().smart(query, history, { searchQuery: short.query || '', models: short.models || [] });
      })
      .catch(function (error) {
        return { error: error.message || 'Модель недоступна', devices: [] };
      });

    smartPromise.then(function (answer) {
      bot.answer = answer;
      bot.state = 'answered';
      bot.offersState = 'loading';
      if (!saveReply()) return;
      if (!answer.error) window.US.notifications.add('Ответ помощника готов', chat.title, chat.id);

      var names = (answer.devices || [])
        .map(function (device) { return device.name; })
        .filter(Boolean)
        .slice(0, 3);

      var offersPromise = names.length
        ? api().offers(names).catch(function () { return { groups: [] }; })
        : api().products(query).catch(function () { return { items: [] }; });

      offersPromise.then(function (result) {
        bot.offersState = 'done';
        var prices = {};
        (result.groups || []).forEach(function (group) {
          if (group.items && group.items.length) {
            var cheapest = group.items.reduce(function (min, item) {
              return (!min || item.price < min.price) ? item : min;
            }, null);
            if (cheapest) prices[group.model] = { price: cheapest.price, shop: cheapest.shop };
          }
        });
        bot.prices = prices;
        var total = (result.groups || []).reduce(function (sum, group) {
          return sum + group.items.length;
        }, 0);

        if (names.length && total === 0) {
          api().products(query)
            .catch(function () { return { items: [] }; })
            .then(function (fallback) {
              bot.offers = fallback;
              bot.state = 'done';
              saveReply();
            });
          return;
        }

        bot.offers = result;
        bot.state = 'done';
        saveReply();
      });
    });
  }

  // ---------- страница ----------

  function render(params) {
    var query = params.get('q') || '';
    var id = params.get('id') || '';

    current = id ? chats().get(id) : null;

    var main = window.US.layout.main();
    main.innerHTML =
      '<div class="page container chat-layout">' +
      sidebarHtml() +
      '<div class="chat">' +
      '<header class="chat__head">' +
      '<h1 class="chat__title">Умный поиск</h1>' +
      '<p class="chat__lead">Опишите, что ищете: «наушники для музыки до 15 000». ' +
      'Подберём модели, сравним характеристики и покажем, где выгоднее.</p>' +
      '</header>' +
      '<div class="chat__thread" data-thread></div>' +
      '<form class="chat__form" data-chat-form>' +
      '<input class="chat__input" type="text" name="q" autocomplete="off" ' +
      'placeholder="Что нужно купить?" aria-label="Запрос для умного поиска">' +
      '<button class="chat__submit" type="submit">Спросить</button>' +
      '</form>' +
      '</div>' +
      '</div>';

    threadEl = main.querySelector('[data-thread]');
    threadEl.addEventListener('click', onThreadClick);
    var form = main.querySelector('[data-chat-form]');
    var input = form.querySelector('.chat__input');

    prepareLoaded();
    renderThread();
    bindSidebar(main);

    if (query) ask(query);
    else resumeOffers();

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var value = (input.value || '').trim();
      if (value.length < 2) return;
      input.value = '';
      ask(value);
      input.focus();
    });

    document.title = 'Умный поиск — Умный Шопинг';
    window.scrollTo(0, 0);
    setTimeout(function () { input.focus(); }, 50);
  }

  window.US = window.US || {};
  window.US.views = window.US.views || {};
  window.US.views.chat = {
    render: render,
    // с главной: запрос стартует сразу, страница откроется с уже идущим ответом
    prefetch: function (query) {
      if (!query) return null;
      var chat = chats().create(query);
      window.US.router.navigate('/chat', new URLSearchParams({ id: chat.id }), { replace: true });
      return chat;
    },
    onParams: function () {},
    destroy: function () {
      threadEl = null;
      current = null;
    },
  };
})();
