(function () {
    'use strict';

    var D = window.SportData;
    var Store = window.SportStore;
    var esc = D.esc;

    var user = Store.user();
    if (!user) {
        location.replace(Store.url('login.php'));
        return;
    }

    var profileEl = document.getElementById('profile');
    var marksList = document.getElementById('marksList');
    var groupsList = document.getElementById('groupsList');
    var marksEmpty = document.getElementById('marksEmpty');
    var groupsEmpty = document.getElementById('groupsEmpty');

    var marks = [];
    var groups = [];

    function initials(name) {
        var words = name.trim().split(/\s+/);
        var letters = words.length > 1
            ? words[0].charAt(0) + words[1].charAt(0)
            : words[0].slice(0, 1);
        return letters.toUpperCase();
    }

    document.getElementById('avatar').textContent = initials(user.name);
    document.getElementById('profileName').textContent = user.name;
    document.getElementById('profileEmail').textContent = user.email || 'Email не указан';

    document.getElementById('logoutBtn').addEventListener('click', async function () {
        await Store.logout();
        Store.flash('Вы вышли из аккаунта');
        location.href = Store.url('index.php');
    });

    function cardHtml(group, actionAttr, actionText) {
        var status = D.STATUS[group.status] || D.STATUS.open;
        // Прошедшие встречи на карте не показываются, поэтому ссылку на карту для них не даём
        var isPast = new Date(group.startsAt).getTime() <= Date.now();
        var mapLink = isPast
            ? ''
            : '<a class="btn btn--outline" href="' + Store.url('map.php') + '#group-' + group.id + '">На карте</a>';

        return '<li class="pcard">' +
            '<div class="pcard__row">' +
            '<span class="chip ' + status.chip + '">' + status.text + '</span>' +
            '<span class="pcard__time">' + esc(group.time) + '</span>' +
            '</div>' +
            '<h3 class="pcard__name">' + esc(group.name) + '</h3>' +
            '<p class="pcard__text">' + esc(group.place) + '</p>' +
            '<p class="pcard__text">' + group.have + ' из ' + group.total + ' · чат с ' + esc(group.chat) + '</p>' +
            (group.desc ? '<p class="pcard__text">' + esc(group.desc) + '</p>' : '') +
            '<div class="pcard__actions">' +
            mapLink +
            '<button class="btn btn--danger" type="button" ' + actionAttr + '="' + group.id + '">' + actionText + '</button>' +
            '</div>' +
            '</li>';
    }

    function render() {
        marksList.innerHTML = marks.map(function (group) {
            return cardHtml(group, 'data-remove', 'Удалить');
        }).join('');

        groupsList.innerHTML = groups.map(function (group) {
            return cardHtml(group, 'data-leave', 'Выйти из группы');
        }).join('');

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

    profileEl.addEventListener('click', async function (event) {
        var button = event.target.closest('[data-remove], [data-leave]');
        if (!button) return;

        if (armed !== button) {
            disarm();
            button.dataset.label = button.textContent;
            button.textContent = 'Точно?';
            button.classList.add('is-confirm');
            armed = button;
            armTimer = setTimeout(disarm, 3000);
            return;
        }

        disarm();
        button.disabled = true;

        try {
            if (button.hasAttribute('data-remove')) {
                var removeId = Number(button.dataset.remove);
                await Store.deleteGroup(removeId);
                marks = marks.filter(function (group) { return group.id !== removeId; });
                window.showToast('Метка удалена');
            } else {
                var leaveId = Number(button.dataset.leave);
                await Store.leave(leaveId);
                groups = groups.filter(function (group) { return group.id !== leaveId; });
                window.showToast('Вы вышли из группы');
            }
            render();
        } catch (error) {
            window.showToast(error.message);
            button.disabled = false;
        }
    });

    async function load() {
        try {
            var data = await Store.profile();
            marks = data.marks || [];
            groups = data.groups || [];
            render();
        } catch (error) {
            if (error.status === 401) {
                location.replace(Store.url('login.php'));
                return;
            }
            window.showToast(error.message);
        }

        profileEl.hidden = false;
    }

    load();
})();
