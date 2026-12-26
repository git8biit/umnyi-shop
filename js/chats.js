(function () {
  'use strict';

  function key() { return window.US.auth.key('chats'); }
  var LIMIT = 30;

  function read() {
    try {
      var raw = window.localStorage.getItem(key());
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter(function (item) {
        return item && typeof item.id === 'string';
      }) : [];
    } catch (error) {
      return [];
    }
  }

  function write(list) {
    try {
      window.localStorage.setItem(key(), JSON.stringify(list.slice(0, LIMIT)));
      return true;
    } catch (error) {
      console.info('[chats] не удалось сохранить историю:', error.message);
      return false;
    }
  }

  function list() {
    return read().sort(function (a, b) {
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });
  }

  function get(id) {
    var found = read().filter(function (item) { return item.id === id; });
    return found.length ? found[0] : null;
  }

  function makeId() {
    return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function create(query) {
    var now = Date.now();
    var chat = {
      id: makeId(),
      query: query,
      title: query.length > 46 ? query.slice(0, 46) + '…' : query,
      createdAt: now,
      updatedAt: now,
      messages: [],
    };
    var all = read();
    all.unshift(chat);
    write(all);
    return chat;
  }

  function update(id, patch) {
    var all = read();
    var index = -1;
    for (var i = 0; i < all.length; i += 1) {
      if (all[i].id === id) { index = i; break; }
    }
    if (index === -1) return null;

    var chat = all[index];
    Object.keys(patch).forEach(function (key) {
      chat[key] = patch[key];
    });
    chat.updatedAt = Date.now();
    all[index] = chat;
    write(all);
    return chat;
  }

  function remove(id) {
    var all = read().filter(function (item) { return item.id !== id; });
    write(all);
    window.US.notifications.removeChat(id);
  }

  function clear() {
    window.localStorage.removeItem(key());
  }

  window.US = window.US || {};
  window.US.chats = {
    list: list,
    get: get,
    create: create,
    update: update,
    remove: remove,
    clear: clear,
  };
})();
