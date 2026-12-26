(function () {
  'use strict';

  async function boot() {
    try { await window.US.auth.init(); } catch (error) { window.US.data.CURRENT_USER = null; }
    window.US.store.init();
    window.US.layout.mount();
    window.US.notifications.mount();

    var router = window.US.router;
    var views = window.US.views;

    router.register('/', views.home);
    router.register('/chat', views.chat);
    router.register('/search', views.search);
    router.register('/cart', views.cart);
    router.register('/compare', views.compare);
    router.register('/account', views.account);
    router.register('/account/preferences', views.account);
    router.register('/account/favorites', views.account);
    router.register('/account/history', views.account);

    router.start(views.notFound);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
