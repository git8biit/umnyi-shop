(function () {
  'use strict';

  const firebaseConfig = {
    apiKey: 'AIzaSyAmQzzHgNjhOFiTTjcbL4dFCaJvx922w_U',
    authDomain: 'umnyi-shop.firebaseapp.com',
    projectId: 'umnyi-shop',
    storageBucket: 'umnyi-shop.firebasestorage.app',
    messagingSenderId: '846955754855',
    appId: '1:846955754855:web:b1b97620622f87bfe82bc2',
  };

  let sdk, auth, user;

  async function init() {
    const load = async () => {
      const [app, methods] = await Promise.all([
        import('https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js'),
      ]);
      const service = methods.initializeAuth(app.initializeApp(firebaseConfig), {
        persistence: methods.browserSessionPersistence,
      });
      await service.authStateReady();
      return [methods, service];
    };
    let timer;
    try {
      [sdk, auth] = await Promise.race([
        load(), new Promise((resolve, reject) => { timer = setTimeout(reject, 8000); }),
      ]);
    } finally { clearTimeout(timer); }
    user = auth.currentUser;
    window.US.data.CURRENT_USER = user ? {
      name: user.displayName || user.email.split('@')[0],
      email: user.email,
      region: 'Не указан',
      memberSince: new Date(user.metadata.creationTime).toLocaleDateString('ru-RU'),
      priorities: [], favoriteCategories: [],
    } : null;
  }

  function key(name) {
    return 'umnyi-shop:' + name + (user ? ':' + user.uid : '');
  }

  function loginPage() {
    const main = window.US.layout.main();
    document.title = 'Вход — Умный Шопинг';
    main.innerHTML =
      '<section class="panel sign-in"><h1>Личный кабинет</h1>' +
      '<form method="post"><label>Электронная почта<input type="email" name="email" required autocomplete="username" maxlength="254"></label>' +
      '<label>Пароль<input type="password" name="password" minlength="6" required autocomplete="current-password" placeholder="Минимум 6 символов"></label>' +
      '<div role="alert" hidden></div>' +
      '<button class="button button--primary" type="submit">Войти</button>' +
      '<button class="button" type="submit" value="register">Зарегистрироваться</button></form></section>';
    const form = main.querySelector('form');
    const error = form.querySelector('[role=alert]');
    if (!auth) {
      form.innerHTML = '<p>Для входа нужен доступ к Firebase. Проверьте подключение к интернету.</p>' +
        '<button type="button" class="button">Повторить</button>';
      form.querySelector('button').onclick = () => location.reload();
      return;
    }
    form.onsubmit = async function (event) {
      event.preventDefault();
      const register = event.submitter && event.submitter.value === 'register';
      const method = register ? sdk.createUserWithEmailAndPassword : sdk.signInWithEmailAndPassword;
      error.hidden = true;
      const buttons = form.querySelectorAll('button');
      buttons.forEach(button => { button.disabled = true; });
      try {
        await method(auth, form.email.value.trim(), form.password.value);
        location.reload();
      } catch (reason) {
        const messages = {
          'auth/email-already-in-use': 'Эта почта уже зарегистрирована. Нажмите «Войти».',
          'auth/weak-password': 'Выберите более длинный пароль.',
          'auth/invalid-email': 'Проверьте адрес электронной почты.',
          'auth/invalid-credential': 'Неверная почта или пароль.',
          'auth/network-request-failed': 'Нет связи с Firebase. Проверьте подключение.',
          'auth/too-many-requests': 'Слишком много попыток. Попробуйте позже.',
        };
        error.textContent = messages[reason.code] || 'Не удалось войти. Проверьте почту и пароль.';
        error.hidden = false;
        buttons.forEach(button => { button.disabled = false; });
      }
    };
  }

  async function logout() {
    await sdk.signOut(auth);
    location.reload();
  }

  window.US.auth = { init, key, loginPage, logout };
})();
