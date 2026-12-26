(function () {
  'use strict';

  var key, records, bell, panel;
  var esc = window.US.ui.esc;

  function read() {
    try {
      var list = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(list)) return list.slice(0, 30);
    } catch (error) {}
    return [];
  }

  function render() {
    var count = records.filter(function (item) { return !item.read; }).length;
    var badge = bell.querySelector('.header__badge');
    badge.hidden = !count;
    badge.textContent = String(count);
    bell.setAttribute('aria-label', count ? 'Уведомления, непрочитанных ' + count : 'Уведомления');
    panel.querySelector('[data-read]').disabled = !count;
    panel.querySelector('[data-clear]').disabled = !records.length;
    panel.querySelector('[data-inbox]').innerHTML = records.map(function (item, index) {
      var when = new Date(item.time).toLocaleString('ru-RU', {
        day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
      });
      var link = item.chat ? '#/chat?id=' + encodeURIComponent(item.chat) : '#/account/favorites';
      return '<a class="notice' + (item.read ? '' : ' notice--new') + '" data-index="' + index +
        '" href="' + link + '"><strong>' + esc(item.title) + '</strong><span>' +
        esc(item.text) + '</span><time>' + esc(when) + '</time></a>';
    }).join('') || '<p>Здесь появятся ответы помощника и новости об избранных товарах.</p>';
  }

  function save() {
    try { localStorage.setItem(key, JSON.stringify(records)); } catch (error) {}
    render();
  }

  function add(title, text, chat) {
    records.unshift({ title: title, text: text, chat: chat, time: Date.now(), read: false });
    records.length = Math.min(30, records.length);
    save();
  }

  function mount() {
    key = window.US.auth.key('notifications');
    records = read();
    var nav = document.querySelector('.header__actions');
    nav.insertAdjacentHTML('afterbegin',
      '<button class="header__action" type="button" popovertarget="inbox" title="Уведомления">' +
      '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" ' +
      'stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true">' +
      '<path d="M18 10a6 6 0 0 0-12 0c0 5-2 5-2 7h16c0-2-2-2-2-7ZM10 20a2.4 2.4 0 0 0 4 0M12 4V2"/></svg>' +
      '<span>Уведомления</span><span class="header__badge" aria-live="polite" hidden></span></button>');
    bell = nav.querySelector('[popovertarget]');
    document.body.insertAdjacentHTML('beforeend',
      '<section class="inbox" id="inbox" popover aria-label="Уведомления">' +
      '<header><h2>Уведомления</h2><button popovertarget="inbox" popovertargetaction="hide" aria-label="Закрыть">×</button></header>' +
      '<div data-inbox></div><footer><button data-read>Прочитать все</button><button data-clear>Очистить</button></footer></section>');
    panel = document.getElementById('inbox');
    panel.addEventListener('beforetoggle', function (event) {
      if (event.newState !== 'open') return;
      var anchor = bell.getBoundingClientRect();
      panel.style.top = (anchor.bottom + 10) + 'px';
      panel.style.right = Math.max(12, Math.min(innerWidth - 360, innerWidth - anchor.right - 90)) + 'px';
    });
    panel.addEventListener('click', function (event) {
      var link = event.target.closest('[data-index]');
      if (link) {
        records[link.dataset.index].read = true;
        panel.hidePopover();
        event.preventDefault();
        window.location.hash = link.hash;
      } else if (event.target.closest('[data-read]')) {
        records.forEach(function (item) { item.read = true; });
      } else if (event.target.closest('[data-clear]')) {
        records = [];
      } else return;
      save();
    });
    window.addEventListener('storage', function (event) {
      if (event.key === key) { records = read(); render(); }
    });
    render();
  }

  function removeChat(id) {
    records = records.filter(function (item) { return item.chat !== id; });
    save();
  }

  window.US.notifications = { mount: mount, add: add, removeChat: removeChat };
})();
