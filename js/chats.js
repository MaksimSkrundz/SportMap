(function () {
    'use strict';

    var MIN = 60000;
    var CHAT_WINDOW = 120 * MIN; // чат открывается за 2 часа до встречи
    var NOW = Date.now();

    // Пока без сервера: примерные чаты. Время встречи считаем от «сейчас», чтобы таймеры были живыми.
    // startsAt — когда начинается встреча (в этот момент чат закрывается).
    var chats = [
        {
            id: 1, name: 'Волейбол', place: 'Парк Жилибера', total: 6, members: 3,
            startsAt: NOW + 95 * MIN,
            messages: [
                { from: 'Анна', text: 'Привет! Я возьму мяч и сетку.', at: NOW - 24 * MIN },
                { from: 'Максим', text: 'Класс. Встречаемся у главного входа?', at: NOW - 18 * MIN },
                { from: 'Анна', text: 'Да, у фонтана. Буду за 10 минут.', at: NOW - 15 * MIN }
            ]
        },
        {
            id: 2, name: 'Бадминтон', place: 'Спорткомплекс в центре', total: 2, members: 1,
            startsAt: NOW + 40 * MIN,
            messages: [
                { from: 'Олег', text: 'Ракетки есть, воланы тоже. Играем на двоих?', at: NOW - 50 * MIN }
            ]
        },
        {
            id: 3, name: 'Баскетбол', place: 'Площадка у ЦСК «Неман»', total: 10, members: 4,
            startsAt: NOW + 300 * MIN,
            messages: []
        },
        {
            id: 4, name: 'Теннис', place: 'Корты на Фолюш', total: 4, members: 4,
            startsAt: NOW - 90 * MIN,
            messages: [
                { from: 'Игорь', text: 'Спасибо за игру, было здорово!', at: NOW - 95 * MIN },
                { from: 'Вы', own: true, text: 'Взаимно, в следующий раз повторим.', at: NOW - 92 * MIN }
            ]
        }
    ];

    var listEl = document.getElementById('chatList');
    var emptyEl = document.getElementById('chatsEmpty');
    var chatsEl = document.getElementById('chats');
    var convEl = document.getElementById('conv');
    var placeholderEl = document.getElementById('convPlaceholder');
    var titleEl = document.getElementById('convTitle');
    var metaEl = document.getElementById('convMeta');
    var timerEl = document.getElementById('convTimer');
    var timerLabel = document.getElementById('timerLabel');
    var timerValue = document.getElementById('timerValue');
    var messagesEl = document.getElementById('convMessages');
    var noticeEl = document.getElementById('convNotice');
    var formEl = document.getElementById('convForm');
    var inputEl = document.getElementById('convInput');
    var sendBtn = document.getElementById('convSend');
    var backBtn = document.getElementById('convBack');

    var activeId = null;
    var lastStates = {};

    function pad(n) { return n < 10 ? '0' + n : String(n); }

    function clock(ts) {
        var d = new Date(ts);
        return pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    // 'upcoming' — ещё не открылся, 'open' — идёт, 'closed' — закрыт
    function stateOf(chat) {
        var now = Date.now();
        if (now < chat.startsAt - CHAT_WINDOW) return 'upcoming';
        if (now < chat.startsAt) return 'open';
        return 'closed';
    }

    function fmtDuration(ms) {
        var total = Math.max(0, Math.ceil(ms / 1000));
        var h = Math.floor(total / 3600);
        var m = Math.floor((total % 3600) / 60);
        var s = total % 60;
        return h > 0 ? h + ':' + pad(m) + ':' + pad(s) : pad(m) + ':' + pad(s);
    }

    function findChat(id) {
        for (var i = 0; i < chats.length; i++) {
            if (chats[i].id === id) return chats[i];
        }
        return null;
    }

    var STATE_CHIP = {
        open: { text: 'Чат открыт', cls: 'chip--soft' },
        upcoming: { text: 'Скоро откроется', cls: 'chip--amber' },
        closed: { text: 'Закрыт', cls: 'chip--full' }
    };

    function previewOf(chat, state) {
        var last = chat.messages[chat.messages.length - 1];
        if (state === 'upcoming') return 'Откроется в ' + clock(chat.startsAt - CHAT_WINDOW);
        if (!last) return 'Сообщений пока нет';
        return (last.own ? 'Вы: ' : last.from + ': ') + last.text;
    }

    /* ===== Список ===== */

    function renderList() {
        listEl.innerHTML = '';
        chats.forEach(function (chat) {
            var state = stateOf(chat);
            var chip = STATE_CHIP[state];
            var last = chat.messages[chat.messages.length - 1];

            var li = document.createElement('li');
            var a = document.createElement('a');
            a.className = 'chat-item chat-item--' + state + (chat.id === activeId ? ' chat-item--active' : '');
            a.href = '#chat-' + chat.id;
            a.dataset.chat = chat.id;

            var avatar = document.createElement('span');
            avatar.className = 'chat-item__avatar';
            avatar.textContent = chat.name.charAt(0);

            var body = document.createElement('span');
            body.className = 'chat-item__body';

            var row = document.createElement('span');
            row.className = 'chat-item__row';
            var name = document.createElement('span');
            name.className = 'chat-item__name';
            name.textContent = chat.name;
            var time = document.createElement('span');
            time.className = 'chat-item__time';
            time.textContent = last && state !== 'upcoming' ? clock(last.at) : clock(chat.startsAt);
            row.appendChild(name);
            row.appendChild(time);

            var preview = document.createElement('span');
            preview.className = 'chat-item__preview';
            preview.textContent = previewOf(chat, state);

            var badge = document.createElement('span');
            badge.className = 'chip ' + chip.cls;
            badge.textContent = chip.text;

            body.appendChild(row);
            body.appendChild(preview);
            body.appendChild(badge);
            a.appendChild(avatar);
            a.appendChild(body);
            li.appendChild(a);
            listEl.appendChild(li);
        });
        emptyEl.hidden = chats.length > 0;
    }

    /* ===== Переписка ===== */

    function messageEl(m) {
        var div = document.createElement('div');
        div.className = 'msg' + (m.own ? ' msg--own' : '');
        if (!m.own) {
            var author = document.createElement('span');
            author.className = 'msg__author';
            author.textContent = m.from;
            div.appendChild(author);
        }
        var text = document.createElement('span');
        text.className = 'msg__text';
        text.textContent = m.text;
        var time = document.createElement('span');
        time.className = 'msg__time';
        time.textContent = clock(m.at);
        div.appendChild(text);
        div.appendChild(time);
        return div;
    }

    function systemEl(text) {
        var div = document.createElement('div');
        div.className = 'msg msg--system';
        div.textContent = text;
        return div;
    }

    function scrollDown() {
        messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function renderConv(chat) {
        var state = stateOf(chat);

        titleEl.textContent = chat.name;
        metaEl.textContent = chat.place + ' · встреча в ' + clock(chat.startsAt) +
            ' · ' + chat.members + ' из ' + chat.total;

        messagesEl.innerHTML = '';
        if (state === 'upcoming') {
            messagesEl.appendChild(systemEl('Чат откроется в ' + clock(chat.startsAt - CHAT_WINDOW)));
        } else {
            messagesEl.appendChild(systemEl('Чат открылся в ' + clock(chat.startsAt - CHAT_WINDOW) +
                '. Договоритесь, где встретитесь.'));
            chat.messages.forEach(function (m) { messagesEl.appendChild(messageEl(m)); });
            if (state === 'closed') messagesEl.appendChild(systemEl('Чат закрыт, встреча началась'));
        }

        var canWrite = state === 'open';
        inputEl.disabled = !canWrite;
        sendBtn.disabled = !canWrite;
        inputEl.placeholder = canWrite ? 'Напишите сообщение' : 'Писать пока нельзя';
        noticeEl.hidden = canWrite;
        if (state === 'upcoming') noticeEl.textContent = 'Писать можно за 2 часа до встречи, с ' + clock(chat.startsAt - CHAT_WINDOW) + '.';
        if (state === 'closed') noticeEl.textContent = 'Чат закрыт. Он работает только до начала встречи.';

        updateTimer(chat);
        scrollDown();
    }

    function updateTimer(chat) {
        var state = stateOf(chat);
        var now = Date.now();
        timerEl.className = 'timer';

        if (state === 'open') {
            var left = chat.startsAt - now;
            timerLabel.textContent = 'Чат закроется через';
            timerValue.textContent = fmtDuration(left);
            timerEl.classList.add(left < 10 * MIN ? 'timer--warn' : 'timer--open');
        } else if (state === 'upcoming') {
            timerLabel.textContent = 'Чат откроется через';
            timerValue.textContent = fmtDuration(chat.startsAt - CHAT_WINDOW - now);
        } else {
            timerLabel.textContent = 'Чат закрыт';
            timerValue.textContent = '';
        }
    }

    /* ===== Выбор чата и адрес (#chat-1) ===== */

    function isDesktop() {
        return window.matchMedia('(min-width: 768px)').matches;
    }

    function parseHash() {
        var m = /^#chat-(\d+)$/.exec(location.hash);
        return m ? Number(m[1]) : null;
    }

    function showChat(id) {
        var chat = id === null ? null : findChat(id);

        // На компьютере всегда показываем какой-нибудь чат
        if (!chat && isDesktop() && chats.length) {
            chat = chats[0];
            history.replaceState(null, '', '#chat-' + chat.id);
        }

        activeId = chat ? chat.id : null;
        chatsEl.classList.toggle('chats--conv', !!chat);
        convEl.hidden = !chat;
        placeholderEl.hidden = !!chat || !chats.length || !isDesktop();

        if (chat) renderConv(chat);
        renderList();
    }

    window.addEventListener('hashchange', function () { showChat(parseHash()); });

    // Переход между телефоном и компьютером (а не любое изменение размера окна)
    window.matchMedia('(min-width: 768px)').addEventListener('change', function () {
        showChat(activeId === null ? parseHash() : activeId);
    });

    // Назад на телефоне: возвращаемся к списку, не покидая страницу
    backBtn.addEventListener('click', function () {
        history.replaceState(null, '', location.pathname + location.search);
        showChat(null);
    });

    /* ===== Отправка сообщения ===== */

    formEl.addEventListener('submit', function (event) {
        event.preventDefault();
        var chat = findChat(activeId);
        var text = inputEl.value.trim();
        if (!chat || !text || stateOf(chat) !== 'open') return;

        var message = { from: 'Вы', own: true, text: text, at: Date.now() };
        chat.messages.push(message);
        messagesEl.appendChild(messageEl(message));
        inputEl.value = '';
        scrollDown();
        renderList();
        inputEl.focus();
    });

    /* ===== Таймер: раз в секунду ===== */

    setInterval(function () {
        var changed = false;
        chats.forEach(function (chat) {
            var state = stateOf(chat);
            if (lastStates[chat.id] !== state) {
                lastStates[chat.id] = state;
                changed = true;
            }
        });

        var chat = findChat(activeId);
        if (changed) {
            if (chat) renderConv(chat);
            renderList();
        } else if (chat) {
            updateTimer(chat);
        }
    }, 1000);

    chats.forEach(function (chat) { lastStates[chat.id] = stateOf(chat); });
    showChat(parseHash());
})();
