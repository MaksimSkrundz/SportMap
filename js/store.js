// Клиент API SportMap. Пользователь приходит с сервера (window.SPORT_USER),
// поэтому шапка не «мигает» после загрузки страницы.
(function () {
    'use strict';

    var BASE = String(window.SPORT_BASE || '').replace(/\/$/, '');
    var FLASH_KEY = 'sportmap:flash';
    var RETURN_KEY = 'sportmap:return';
    var user = window.SPORT_USER || null;

    function apiUrl(path) {
        return BASE + '/api/' + String(path).replace(/^\//, '');
    }

    async function request(path, options) {
        options = options || {};

        var headers = Object.assign({ 'Accept': 'application/json' }, options.headers || {});
        var body = options.body;

        if (body !== undefined && body !== null && typeof body !== 'string') {
            headers['Content-Type'] = 'application/json';
            body = JSON.stringify(body);
        }

        var response;
        try {
            response = await fetch(apiUrl(path), Object.assign(
                { credentials: 'same-origin' },
                options,
                { headers: headers, body: body }
            ));
        } catch (error) {
            throw new Error('Нет связи с сервером. Проверьте, что OpenServer запущен.');
        }

        var data = null;
        try {
            data = await response.json();
        } catch (error) {
            // ниже покажем понятную ошибку
        }

        if (!response.ok || (data && data.ok === false)) {
            var apiError = new Error((data && data.error) || ('Ошибка сервера (' + response.status + ').'));
            apiError.status = response.status;
            apiError.field = data && data.field ? data.field : null;
            throw apiError;
        }

        return data || {};
    }

    function setUser(nextUser) {
        user = nextUser || null;
        document.documentElement.classList.toggle('is-auth', !!user);
    }

    function flash(text) {
        try {
            sessionStorage.setItem(FLASH_KEY, text);
        } catch (error) {
            // приватный режим браузера
        }
    }

    function takeFlash() {
        try {
            var text = sessionStorage.getItem(FLASH_KEY);
            if (text) sessionStorage.removeItem(FLASH_KEY);
            return text;
        } catch (error) {
            return null;
        }
    }

    // Куда вернуть человека после входа: например, к конкретной метке на карте
    function setReturn(path) {
        try {
            sessionStorage.setItem(RETURN_KEY, path);
        } catch (error) {
            // приватный режим браузера
        }
    }

    function takeReturn() {
        try {
            var path = sessionStorage.getItem(RETURN_KEY);
            if (path) sessionStorage.removeItem(RETURN_KEY);
            return path;
        } catch (error) {
            return null;
        }
    }

    var SportStore = {
        user: function () {
            return user;
        },

        api: request,

        url: function (path) {
            path = String(path || '').replace(/^\//, '');
            return BASE + '/' + path;
        },

        login: async function (login, password) {
            var data = await request('auth.php', {
                method: 'POST',
                body: { action: 'login', login: login, password: password }
            });
            setUser(data.user);
            return data.user;
        },

        register: async function (payload) {
            var data = await request('auth.php', {
                method: 'POST',
                body: Object.assign({ action: 'register' }, payload)
            });
            setUser(data.user);
            return data.user;
        },

        logout: async function () {
            try {
                await request('auth.php', { method: 'POST', body: { action: 'logout' } });
            } catch (error) {
                // всё равно выходим на клиенте
            }
            setUser(null);
        },

        refreshUser: async function () {
            var data = await request('auth.php');
            setUser(data.user);
            return data.user;
        },

        groups: function (params) {
            var query = params ? '?' + new URLSearchParams(params).toString() : '';
            return request('groups.php' + query);
        },

        createGroup: function (payload) {
            return request('groups.php', {
                method: 'POST',
                body: Object.assign({ action: 'create' }, payload)
            });
        },

        deleteGroup: function (id) {
            return request('groups.php', {
                method: 'POST',
                body: { action: 'delete', id: id }
            });
        },

        join: function (id) {
            return request('join.php', {
                method: 'POST',
                body: { action: 'join', id: id }
            });
        },

        leave: function (id) {
            return request('join.php', {
                method: 'POST',
                body: { action: 'leave', id: id }
            });
        },

        profile: function () {
            return request('profile.php');
        },

        chats: function (id) {
            return request('chats.php' + (id ? '?id=' + encodeURIComponent(id) : ''));
        },

        sendMessage: function (id, message) {
            return request('chats.php', {
                method: 'POST',
                body: { id: id, message: message }
            });
        },

        flash: flash,
        takeFlash: takeFlash,
        setReturn: setReturn,
        takeReturn: takeReturn
    };

    window.SportStore = SportStore;

    if (user) {
        document.documentElement.classList.add('is-auth');
    }
})();
