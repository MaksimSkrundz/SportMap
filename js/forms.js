// Проверка форм входа и регистрации.
// Пока нет сервера, «вход» только запоминает имя в браузере (js/store.js). Пароль нигде не хранится.
(function () {
    'use strict';

    var Store = window.SportStore;
    var form = document.querySelector('form[data-form]');
    if (!form) return;

    // Уже вошли: на этих страницах делать нечего
    if (Store.user()) {
        location.replace('profile.html');
        return;
    }

    var kind = form.dataset.form; // 'login' или 'register'

    var rules = {
        register: {
            username: function (v) {
                v = v.trim();
                if (v.length < 2) return 'Имя должно быть не короче 2 символов.';
                if (v.length > 30) return 'Имя должно быть не длиннее 30 символов.';
                if (!/^[\p{L}\d _.\-]+$/u.test(v)) return 'Только буквы, цифры, пробел, точка, дефис и подчёркивание.';
                return '';
            },
            email: function (v) {
                return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Введите email в формате name@example.com.';
            },
            password: function (v) {
                return v.length >= 8 ? '' : 'Пароль должен быть не короче 8 символов.';
            },
            password2: function (v, values) {
                return v === values.password ? '' : 'Пароли не совпадают.';
            }
        },
        login: {
            login: function (v) { return v.trim() ? '' : 'Введите логин.'; },
            password: function (v) { return v ? '' : 'Введите пароль.'; }
        }
    }[kind];

    // Под каждым полем создаём место для текста ошибки
    Object.keys(rules).forEach(function (name) {
        var input = form.elements[name];
        var box = document.createElement('p');
        box.className = 'field__error';
        box.id = input.id + '-error';
        box.hidden = true;
        input.insertAdjacentElement('afterend', box);
        input.setAttribute('aria-describedby', box.id);
    });

    function values() {
        var out = {};
        Object.keys(rules).forEach(function (name) { out[name] = form.elements[name].value; });
        return out;
    }

    function check(name) {
        var input = form.elements[name];
        var box = document.getElementById(input.id + '-error');
        var message = rules[name](input.value, values());
        input.classList.toggle('field__control--invalid', !!message);
        input.setAttribute('aria-invalid', message ? 'true' : 'false');
        box.textContent = message;
        box.hidden = !message;
        return !message;
    }

    // Пока человек исправляет поле, снимаем ошибку, как только оно стало верным
    form.addEventListener('input', function (event) {
        var name = event.target.name;
        if (!rules[name]) return;
        if (event.target.classList.contains('field__control--invalid')) check(name);
        if (name === 'password' && kind === 'register' && form.elements.password2.value) check('password2');
    });

    form.addEventListener('submit', function (event) {
        event.preventDefault();

        var firstBad = null;
        Object.keys(rules).forEach(function (name) {
            if (!check(name) && !firstBad) firstBad = form.elements[name];
        });
        if (firstBad) {
            firstBad.focus();
            return;
        }

        if (kind === 'register') {
            var name = form.elements.username.value.trim();
            Store.login({ name: name, email: form.elements.email.value.trim() });
            Store.flash('Аккаунт создан. Добро пожаловать, ' + name + '!');
        } else {
            var login = form.elements.login.value.trim();
            Store.login({ name: login });
            Store.flash('Вы вошли как ' + login);
        }
        location.href = 'map.html';
    });
})();
