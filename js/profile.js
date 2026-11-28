(function () {
    'use strict';

    var D = window.SportData;
    var Store = window.SportStore;
    var esc = D.esc;

    var user = Store.user();
    if (!user) {
        // Профиль только для вошедших
        location.replace('login.html');
        return;
    }

    var profileEl = document.getElementById('profile');
    var marksList = document.getElementById('marksList');
    var groupsList = document.getElementById('groupsList');
    var marksEmpty = document.getElementById('marksEmpty');
    var groupsEmpty = document.getElementById('groupsEmpty');

    function initials(name) {
        var words = name.trim().split(/\s+/);
        var letters = words.length > 1 ? words[0].charAt(0) + words[1].charAt(0) : words[0].slice(0, 1);
        return letters.toUpperCase();
    }

    document.getElementById('avatar').textContent = initials(user.name);
    document.getElementById('profileName').textContent = user.name;
    document.getElementById('profileEmail').textContent = user.email || 'Email не указан';

    document.getElementById('logoutBtn').addEventListener('click', function () {
        Store.logout();
        Store.flash('Вы вышли из аккаунта');
        location.href = 'index.html';
    });

    function cardHtml(g, actionAttr, actionText) {
        var st = D.STATUS[D.statusFor(g.have, g.total)];
        return '<li class="pcard">' +
            '<div class="pcard__row">' +
            '<span class="chip ' + st.chip + '">' + st.text + '</span>' +
            '<span class="pcard__time">' + esc(g.time) + '</span>' +
            '</div>' +
            '<h3 class="pcard__name">' + esc(g.name) + '</h3>' +
            '<p class="pcard__text">' + esc(g.place) + '</p>' +
            '<p class="pcard__text">' + g.have + ' из ' + g.total + ' · чат с ' + esc(g.chat) + '</p>' +
            (g.desc ? '<p class="pcard__text">' + esc(g.desc) + '</p>' : '') +
            '<div class="pcard__actions">' +
            '<a class="btn btn--outline" href="map.html#group-' + g.id + '">На карте</a>' +
            '<button class="btn btn--danger" type="button" ' + actionAttr + '="' + g.id + '">' + actionText + '</button>' +
            '</div>' +
            '</li>';
    }

    function render() {
        var marks = Store.marks().slice().reverse(); // новые сверху

        var joinedIds = Store.joined();
        var groups = D.BASE_GROUPS.filter(function (g) { return joinedIds.indexOf(g.id) !== -1; })
            .map(function (g) { return Object.assign({}, g, { have: g.have + 1 }); }); // вы уже в группе

        marksList.innerHTML = marks.map(function (g) { return cardHtml(g, 'data-remove', 'Удалить'); }).join('');
        groupsList.innerHTML = groups.map(function (g) { return cardHtml(g, 'data-leave', 'Выйти из группы'); }).join('');

        marksEmpty.hidden = marks.length > 0;
        groupsEmpty.hidden = groups.length > 0;
        document.getElementById('statMarks').textContent = marks.length;
        document.getElementById('statGroups').textContent = groups.length;
    }

    // Опасное действие в два клика: первый меняет надпись, второй выполняет
    var armed = null;
    var armTimer = null;

    function disarm() {
        if (armed) {
            armed.classList.remove('is-confirm');
            armed.textContent = armed.dataset.label;
        }
        armed = null;
        clearTimeout(armTimer);
    }

    profileEl.addEventListener('click', function (event) {
        var btn = event.target.closest('[data-remove], [data-leave]');
        if (!btn) return;

        if (armed !== btn) {
            disarm();
            btn.dataset.label = btn.textContent;
            btn.textContent = 'Точно?';
            btn.classList.add('is-confirm');
            armed = btn;
            armTimer = setTimeout(disarm, 3000);
            return;
        }

        disarm();
        if (btn.hasAttribute('data-remove')) {
            Store.removeMark(Number(btn.dataset.remove));
            window.showToast('Метка удалена');
        } else {
            Store.leave(Number(btn.dataset.leave));
            window.showToast('Вы вышли из группы');
        }
        render();
    });

    render();
    profileEl.hidden = false;
})();
