// Проверка и отправка форм входа и регистрации через API.
(function () {
    'use strict';

    var Store = window.SportStore;
    var form = document.querySelector('form[data-form]');
    if (!form) return;

    // Уже вошли: на этих страницах делать нечего
    if (Store.user()) {
        location.replace(Store.url('profile.php'));
        return;
    }

    var kind = form.dataset.form; // 'login' или 'register'
    var formError = document.getElementById('formError');

    var rules = {
        register: {
            username: function (value) {
                value = value.trim();
                if (value.length < 2) return 'Имя должно быть не короче 2 символов.';
                if (value.length > 30) return 'Имя должно быть не длиннее 30 символов.';
                if (!/^[\p{L}\d _.\-]+$/u.test(value)) {
                    return 'Только буквы, цифры, пробел, точка, дефис и подчёркивание.';
                }
                return '';
            },
            email: function (value) {
                return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
                    ? ''
                    : 'Введите email в формате name@example.com.';
            },
            password: function (value) {
                return value.length >= 8 ? '' : 'Пароль должен быть не короче 8 символов.';
            },
            password2: function (value, values) {
                return value === values.password ? '' : 'Пароли не совпадают.';
            }
        },
        login: {
            login: function (value) {
                return value.trim() ? '' : 'Введите логин.';
            },
            password: function (value) {
                return value ? '' : 'Введите пароль.';
            }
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
        var result = {};
        Object.keys(rules).forEach(function (name) {
            result[name] = form.elements[name].value;
        });
        return result;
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

    function setFormError(text) {
        if (!formError) return;
        formError.textContent = text || '';
        formError.hidden = !text;
    }

    function showServerError(error) {
        if (error.field && form.elements[error.field]) {
            var input = form.elements[error.field];
            var box = document.getElementById(input.id + '-error');
            if (box) {
                box.textContent = error.message;
                box.hidden = false;
            }
            input.classList.add('field__control--invalid');
            input.setAttribute('aria-invalid', 'true');
            input.focus();
            return;
        }

        setFormError(error.message);
    }

    // Пока человек исправляет поле, снимаем ошибку, как только оно стало верным
    form.addEventListener('input', function (event) {
        setFormError('');

        var name = event.target.name;
        if (!rules[name]) return;

        if (event.target.classList.contains('field__control--invalid')) check(name);
        if (name === 'password' && kind === 'register' && form.elements.password2.value) {
            check('password2');
        }
    });

    form.addEventListener('submit', async function (event) {
        event.preventDefault();
        setFormError('');

        var firstBad = null;
        Object.keys(rules).forEach(function (name) {
            if (!check(name) && !firstBad) firstBad = form.elements[name];
        });

        if (firstBad) {
            firstBad.focus();
            return;
        }

        var submit = form.querySelector('button[type="submit"]');
        if (submit) submit.disabled = true;

        try {
            if (kind === 'register') {
                var name = form.elements.username.value.trim();
                await Store.register({
                    username: name,
                    email: form.elements.email.value.trim(),
                    password: form.elements.password.value
                });
                Store.flash('Аккаунт создан. Добро пожаловать, ' + name + '!');
            } else {
                var login = form.elements.login.value.trim();
                await Store.login(login, form.elements.password.value);
                Store.flash('Вы вошли как ' + login);
            }

            // Если человек пришёл из «Присоединиться» на главной, вернём его к этой группе
            var returnTo = Store.takeReturn();
            var safeReturn = returnTo && returnTo.charAt(0) === '/' &&
                returnTo.charAt(1) !== '/' && returnTo.charAt(1) !== '\\';

            location.href = safeReturn ? returnTo : Store.url('map.php');
        } catch (error) {
            showServerError(error);
        } finally {
            if (submit) submit.disabled = false;
        }
    });
})();
