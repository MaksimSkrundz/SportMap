// Временная «сессия» и хранилище на localStorage, пока нет PHP и базы.
// Подключается в <head> каждой страницы, чтобы шапка не «мигала».
// Когда появится сервер, замените функции этого файла запросами к PHP, остальной код менять не придётся.
(function () {
    'use strict';

    var USER_KEY = 'sportmap:user';
    var FLASH_KEY = 'sportmap:flash';

    function read(key, fallback) {
        try {
            var raw = localStorage.getItem(key);
            return raw === null ? fallback : JSON.parse(raw);
        } catch (e) {
            return fallback;
        }
    }

    function write(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* приватный режим */ }
    }

    function user() {
        var u = read(USER_KEY, null);
        return u && u.name ? u : null;
    }

    // Данные каждого пользователя храним отдельно
    function userKey(prefix) {
        var u = user();
        return u ? 'sportmap:' + prefix + ':' + u.name.toLowerCase() : null;
    }

    function list(prefix) {
        var key = userKey(prefix);
        return key ? read(key, []) : [];
    }

    function save(prefix, value) {
        var key = userKey(prefix);
        if (key) write(key, value);
    }

    var SportStore = {
        user: user,

        login: function (u) { write(USER_KEY, { name: u.name, email: u.email || '' }); },

        logout: function () {
            try { localStorage.removeItem(USER_KEY); } catch (e) { /* ничего */ }
        },

        // Мои метки (группы, которые я создал)
        marks: function () { return list('marks'); },
        addMark: function (g) {
            var marks = list('marks');
            marks.push(g);
            save('marks', marks);
        },
        removeMark: function (id) {
            save('marks', list('marks').filter(function (g) { return g.id !== id; }));
        },

        // Группы, к которым я присоединился (id)
        joined: function () { return list('joined'); },
        join: function (id) {
            var ids = list('joined');
            if (ids.indexOf(id) === -1) ids.push(id);
            save('joined', ids);
        },
        leave: function (id) {
            save('joined', list('joined').filter(function (x) { return x !== id; }));
        },

        // Уведомление, которое покажется после перехода на другую страницу
        flash: function (text) {
            try { sessionStorage.setItem(FLASH_KEY, text); } catch (e) { /* ничего */ }
        },
        takeFlash: function () {
            try {
                var text = sessionStorage.getItem(FLASH_KEY);
                if (text) sessionStorage.removeItem(FLASH_KEY);
                return text;
            } catch (e) {
                return null;
            }
        }
    };

    window.SportStore = SportStore;

    // Шапка: если вошли, прячем «Войти / Регистрация» (стиль .is-auth в style.css)
    if (user()) document.documentElement.classList.add('is-auth');
})();
