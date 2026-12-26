(function () {
  'use strict';

  var local = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  var API_BASE = local ? 'http://127.0.0.1:8000' : '';

  function buildUrl(query, options) {
    var params = new URLSearchParams();
    params.set('query', query);
    params.set('force_parse', options.forceParse ? 'true' : 'false');
    params.set('limit', String(options.limit || 5));
    return API_BASE + '/search?' + params.toString();
  }

  function search(query, options) {
    var settings = options || {};
    var controller = new AbortController();
    var timeout = window.setTimeout(function () {
      controller.abort();
    }, settings.timeout || (settings.forceParse ? 120000 : 4000));

    return fetch(buildUrl(query, settings), { signal: controller.signal })
      .then(function (response) {
        if (!response.ok) throw new Error('API вернул ' + response.status);
        return response.json();
      })
      .finally(function () {
        window.clearTimeout(timeout);
      });
  }

  function isAbort(error) {
    return error && (error.name === 'AbortError' || error.code === 20);
  }

  function products(query, options) {
    var settings = options || {};
    var params = new URLSearchParams();
    params.set('query', query);
    params.set('limit', String(settings.limit || 5));
    params.set('auto_parse', settings.autoParse === false ? 'false' : 'true');

    var controller = new AbortController();
    var timeout = window.setTimeout(function () {
      controller.abort();
    }, settings.timeout || 150000);

    return fetch(API_BASE + '/products?' + params.toString(), { signal: controller.signal })
      .then(function (response) {
        if (!response.ok) throw new Error('API вернул ' + response.status);
        return response.json();
      })
      .finally(function () {
        window.clearTimeout(timeout);
      });
  }

  function catalog(page, limit) {
    var params = new URLSearchParams();
    params.set('page', String(page || 1));
    params.set('limit', String(limit || 12));

    return fetch(API_BASE + '/catalog?' + params.toString())
      .then(function (response) {
        if (!response.ok) throw new Error('API вернул ' + response.status);
        return response.json();
      });
  }

  function smartLegacy(query, history, options) {
    var settings = options || {};
    var controller = new AbortController();
    var timeout = window.setTimeout(function () {
      controller.abort();
    }, settings.timeout || 120000);

    return fetch(API_BASE + '/smart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: query, history: history || [], search_query: settings.searchQuery || '', models: settings.models || [] }),
      signal: controller.signal,
    })
      .then(function (response) {
        if (!response.ok) throw new Error('API вернул ' + response.status);
        return response.json();
      })
      .finally(function () {
        window.clearTimeout(timeout);
      });
  }

  function smart(query, history, options) {
    var settings = options || {};
    var controller = new AbortController();
    var timeout = window.setTimeout(function () {
      controller.abort();
    }, settings.timeout || 240000);

    return fetch(API_BASE + '/agent/smart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: query, history: history || [], search_query: settings.searchQuery || '', models: settings.models || [] }),
      signal: controller.signal,
    })
      .then(function (response) {
        if (!response.ok) throw new Error('API вернул ' + response.status);
        return response.json();
      })
      .catch(function () {
        return smartLegacy(query, history, settings);
      })
      .finally(function () {
        window.clearTimeout(timeout);
      });
  }

  function smartQuery(query) {
    return fetch(API_BASE + '/smart/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: query }),
    })
      .then(function (response) {
        if (!response.ok) throw new Error('API вернул ' + response.status);
        return response.json();
      });
  }

  function offers(models, options) {
    var settings = options || {};
    var controller = new AbortController();
    var timeout = window.setTimeout(function () {
      controller.abort();
    }, settings.timeout || 240000);

    return fetch(API_BASE + '/offers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ models: models, limit: settings.limit || 3 }),
      signal: controller.signal,
    })
      .then(function (response) {
        if (!response.ok) throw new Error('API вернул ' + response.status);
        return response.json();
      })
      .finally(function () {
        window.clearTimeout(timeout);
      });
  }

  window.US = window.US || {};
  function unavailable() {
    return Promise.reject(new Error('Для помощника и актуальных цен нужен сервер магазина.'));
  }

  window.US.api = {
    base: API_BASE,
    search: local ? search : unavailable,
    products: local ? products : unavailable,
    catalog: local ? catalog : unavailable,
    smart: local ? smart : unavailable,
    smartQuery: local ? smartQuery : unavailable,
    offers: local ? offers : unavailable,
    isAbort: isAbort,
  };
})();
