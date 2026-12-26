(function () {
  'use strict';

  var STORAGE_KEY;
  var listeners = [];
  var ids = [];
  var saved = {};

  function init() {
    STORAGE_KEY = window.US.auth.key('favorites');
    ids = read();
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY + ':items')) || {}; } catch (error) {}
  }

  function read() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(function (item) { return typeof item === 'string'; }) : [];
    } catch (error) {
      return [];
    }
  }

  function save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
      window.localStorage.setItem(STORAGE_KEY + ':items', JSON.stringify(saved));
    } catch (error) {
    }
  }

  function count() {
    return ids.length;
  }

  function isFavorite(id) {
    return ids.indexOf(id) !== -1;
  }

  function toggle(id) {
    var index = ids.indexOf(id);
    var live = window.US.live.get(id);
    var item = live || window.US.data.CATALOG.find(function (p) { return p.id === id; });
    if (index === -1) {
      ids.push(id);
      if (live) saved[id] = live;
      if (item) window.US.notifications.add('Добавлено в избранное', item.title);
    } else {
      ids.splice(index, 1);
      delete saved[id];
    }
    save();
    notify();
  }

  function updatePrices(items) {
    var changed = false;
    items.forEach(function (item) {
      var previous = saved[item.id];
      if (!isFavorite(item.id) || !(item.minPrice > 0)) return;
      if (previous && item.minPrice < previous.minPrice) {
        var price = window.US.format.price;
        window.US.notifications.add('Цена снизилась', item.title + ' · ' +
          price(previous.minPrice) + ' → ' + price(item.minPrice));
      }
      saved[item.id] = item;
      changed = true;
    });
    if (changed) save();
  }

  function updateBadges() {
    var badges = document.querySelectorAll('[data-fav-count]');
    for (var i = 0; i < badges.length; i += 1) {
      badges[i].textContent = String(ids.length);
      badges[i].hidden = ids.length === 0;
    }
  }

  function refreshButtons() {
    var buttons = document.querySelectorAll('[data-fav]');
    for (var i = 0; i < buttons.length; i += 1) {
      var id = buttons[i].getAttribute('data-fav');
      var active = isFavorite(id);
      buttons[i].textContent = active ? 'В избранном' : 'В избранное';
      buttons[i].classList.toggle('button--active', active);
      buttons[i].setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  function notify() {
    updateBadges();
    refreshButtons();
    listeners.forEach(function (listener) {
      try {
        listener(ids);
      } catch (error) {
        console.error(error);
      }
    });
  }

  function subscribe(listener) {
    listeners.push(listener);
    return function () {
      listeners = listeners.filter(function (item) { return item !== listener; });
    };
  }

  window.US = window.US || {};
  window.US.store = {
    init: init,
    updatePrices: updatePrices,
    saved: function () { return ids.map(function (id) { return saved[id]; }).filter(Boolean); },
    count: count,
    ids: function () { return ids.slice(); },
    isFavorite: isFavorite,
    toggle: toggle,
    subscribe: subscribe,
    notify: notify,
  };
})();
