(function () {
    'use strict';

    var MIN = 60000;
    var CHAT_WINDOW = 120 * MIN;
    var Store = window.SportStore;

    var listEl = document.getElementById('chatList');
    var emptyEl = document.getElementById('chatsEmpty');
    var emptyTitle = document.getElementById('chatsEmptyTitle');
    var emptyText = document.getElementById('chatsEmptyText');
    var emptyLink = document.getElementById('chatsEmptyLink');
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

    var chats = [];
    var activeId = null;
    var lastStates = {};
    var isGuest = false;

    function pad(number) {
        return number < 10 ? '0' + number : String(number);
    }

    // Время показываем по Минску, чтобы оно совпадало с временем метки на карте
    var timeFormat = null;
    try {
        timeFormat = new Intl.DateTimeFormat('ru-RU', {
            timeZone: 'Europe/Minsk',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23'
        });
    } catch (error) {
        timeFormat = null;
    }

    function clock(value) {
        var date = new Date(value);
        if (timeFormat) return timeFormat.format(date);
        return pad(date.getHours()) + ':' + pad(date.getMinutes());
    }

    function startOf(chat) {
        return new Date(chat.startsAt).getTime();
    }

    // 'upcoming' — ещё не открылся, 'open' — идёт, 'closed' — закрыт
    function stateOf(chat) {
        var now = Date.now();
        var start = startOf(chat);
        if (now < start - CHAT_WINDOW) return 'upcoming';
        if (now < start) return 'open';
        return 'closed';
    }

    function fmtDuration(ms) {
        var total = Math.max(0, Math.ceil(ms / 1000));
        var hours = Math.floor(total / 3600);
        var minutes = Math.floor((total % 3600) / 60);
        var seconds = total % 60;
        return hours > 0
            ? hours + ':' + pad(minutes) + ':' + pad(seconds)
            : pad(minutes) + ':' + pad(seconds);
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
        if (state === 'upcoming') {
            return 'Откроется в ' + clock(startOf(chat) - CHAT_WINDOW);
        }
        var last = chat.lastMessage;
        if (!last) return 'Сообщений пока нет';
        return (last.own ? 'Вы: ' : last.from + ': ') + last.text;
    }

    function setDefaultEmpty() {
        emptyTitle.textContent = 'Пока нет чатов';
        emptyText.textContent = 'Присоединитесь к группе на карте, и её чат появится здесь.';
        emptyLink.textContent = 'Открыть карту';
        emptyLink.href = Store.url('map.php');
    }

    function showGuest() {
        isGuest = true;
        chats = [];
        activeId = null;
        listEl.innerHTML = '';
        chatsEl.classList.remove('chats--conv');
        convEl.hidden = true;
        placeholderEl.hidden = true;
        emptyEl.hidden = false;
        emptyTitle.textContent = 'Войдите в аккаунт';
        emptyText.textContent = 'Чтобы видеть чаты своих групп, войдите или зарегистрируйтесь.';
        emptyLink.textContent = 'Войти';
        emptyLink.href = Store.url('login.php');
    }

    /* ===== Список ===== */

    function renderList() {
        listEl.innerHTML = '';

        chats.forEach(function (chat) {
            var state = stateOf(chat);
            var chip = STATE_CHIP[state];
            var last = chat.lastMessage;

            var li = document.createElement('li');
            var link = document.createElement('a');
            link.className = 'chat-item chat-item--' + state + (chat.id === activeId ? ' chat-item--active' : '');
            link.href = '#chat-' + chat.id;
            link.dataset.chat = chat.id;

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
            link.appendChild(avatar);
            link.appendChild(body);
            li.appendChild(link);
            listEl.appendChild(li);
        });

        emptyEl.hidden = chats.length > 0;
        if (!isGuest) setDefaultEmpty();
    }

    /* ===== Переписка ===== */

    function messageEl(message) {
        var div = document.createElement('div');
        div.className = 'msg' + (message.own ? ' msg--own' : '');

        if (!message.own) {
            var author = document.createElement('span');
            author.className = 'msg__author';
            author.textContent = message.from;
            div.appendChild(author);
        }

        var text = document.createElement('span');
        text.className = 'msg__text';
        text.textContent = message.text;

        var time = document.createElement('span');
        time.className = 'msg__time';
        time.textContent = clock(message.at);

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
            messagesEl.appendChild(systemEl('Чат откроется в ' + clock(startOf(chat) - CHAT_WINDOW)));
        } else if (!chat.messages) {
            messagesEl.appendChild(systemEl('Загрузка сообщений…'));
        } else {
            messagesEl.appendChild(systemEl('Чат открылся в ' + clock(startOf(chat) - CHAT_WINDOW) +
                '. Договоритесь, где встретитесь.'));
            chat.messages.forEach(function (message) {
                messagesEl.appendChild(messageEl(message));
            });
            if (state === 'closed') {
                messagesEl.appendChild(systemEl('Чат закрыт, встреча началась'));
            }
        }

        var loaded = Array.isArray(chat.messages);
        var canWrite = state === 'open' && loaded;
        inputEl.disabled = !canWrite;
        sendBtn.disabled = !canWrite;
        inputEl.placeholder = canWrite
            ? 'Напишите сообщение'
            : (state === 'open' ? 'Загрузка чата…' : 'Писать пока нельзя');
        noticeEl.hidden = canWrite;

        if (state === 'upcoming') {
            noticeEl.textContent = 'Писать можно за 2 часа до встречи, с ' +
                clock(startOf(chat) - CHAT_WINDOW) + '.';
        }
        if (state === 'closed') {
            noticeEl.textContent = 'Чат закрыт. Он работает только до начала встречи.';
        }

        updateTimer(chat);
        scrollDown();
    }

    function updateTimer(chat) {
        var state = stateOf(chat);
        var now = Date.now();
        timerEl.className = 'timer';

        if (state === 'open') {
            var left = startOf(chat) - now;
            timerLabel.textContent = 'Чат закроется через';
            timerValue.textContent = fmtDuration(left);
            timerEl.classList.add(left < 10 * MIN ? 'timer--warn' : 'timer--open');
        } else if (state === 'upcoming') {
            timerLabel.textContent = 'Чат откроется через';
            timerValue.textContent = fmtDuration(startOf(chat) - CHAT_WINDOW - now);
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
        var match = /^#chat-(\d+)$/.exec(location.hash);
        return match ? Number(match[1]) : null;
    }

    async function loadMessages(chat) {
        if (Array.isArray(chat.messages) || chat.loading) return;

        chat.loading = true;

        try {
            var data = await Store.chats(chat.id);
            Object.assign(chat, data.chat);
        } catch (error) {
            if (error.status === 401) {
                showGuest();
                return;
            }
            window.showToast(error.message);
        } finally {
            chat.loading = false;
        }
    }

    async function showChat(id) {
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

        renderList();

        if (!chat) return;

        renderConv(chat);

        if (!Array.isArray(chat.messages)) {
            await loadMessages(chat);
            if (activeId === chat.id) {
                renderConv(chat);
                renderList();
            }
        }
    }

    window.addEventListener('hashchange', function () {
        showChat(parseHash());
    });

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

    formEl.addEventListener('submit', async function (event) {
        event.preventDefault();

        var chat = findChat(activeId);
        var text = inputEl.value.trim();
        if (!chat || !text || stateOf(chat) !== 'open' || !Array.isArray(chat.messages)) return;

        sendBtn.disabled = true;

        try {
            var data = await Store.sendMessage(chat.id, text);

            chat.messages = chat.messages || [];
            chat.messages.push(data.message);
            chat.lastMessage = data.message;

            messagesEl.appendChild(messageEl(data.message));
            inputEl.value = '';
            scrollDown();
            renderList();
            inputEl.focus();
        } catch (error) {
            if (error.status === 401) {
                showGuest();
                return;
            }
            window.showToast(error.message);
        } finally {
            sendBtn.disabled = stateOf(chat) !== 'open';
        }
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
            if (chat) {
                renderConv(chat);

                // Чат только что открылся, а сообщения ещё не загружены
                if (stateOf(chat) !== 'upcoming' && !Array.isArray(chat.messages)) {
                    loadMessages(chat).then(function () {
                        if (activeId === chat.id) {
                            renderConv(chat);
                            renderList();
                        }
                    });
                }
            }
            renderList();
        } else if (chat) {
            updateTimer(chat);
        }
    }, 1000);

    async function load() {
        if (!Store.user()) {
            showGuest();
            return;
        }

        try {
            var data = await Store.chats();
            chats = data.chats || [];
            chats.forEach(function (chat) {
                lastStates[chat.id] = stateOf(chat);
            });
            renderList();
            await showChat(parseHash());
        } catch (error) {
            if (error.status === 401) {
                showGuest();
                return;
            }
            window.showToast(error.message);
            renderList();
        }
    }

    load();
})();
