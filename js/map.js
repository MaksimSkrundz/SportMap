(function () {
    'use strict';

    var D = window.SportData;
    var Store = window.SportStore;
    var SPORTS = D.SPORTS;
    var STATUS = D.STATUS;
    var esc = D.esc;

    var mapBox = document.getElementById('map');
    var resultsEl = document.querySelector('.results');
    var countEl = document.querySelector('.sidebar__count');
    var emptyEl = document.getElementById('resultsEmpty');
    var searchEl = document.querySelector('input[name="q"]');

    var GROUPS = (window.SPORT_GROUPS || []).map(function (group) {
        return Object.assign({}, group);
    });

    var items = {};
    var openedId = null;
    var map = null;

    function latLng(group) {
        return [group.lat, group.lng];
    }

    function findGroup(id) {
        for (var i = 0; i < GROUPS.length; i++) {
            if (GROUPS[i].id === id) return GROUPS[i];
        }
        return null;
    }

    /* ===== Разметка карточек ===== */

    function popupHtml(group) {
        var status = STATUS[group.status] || STATUS.open;
        var button;

        if (group.mine || group.joined) {
            button = '<span class="btn gp__btn gp__btn--full">Вы в группе</span>';
        } else if (group.status === 'full') {
            button = '<span class="btn gp__btn gp__btn--full">Группа набрана</span>';
        } else {
            button = '<button class="btn btn--primary gp__btn" type="button" data-join="' + group.id + '">Присоединиться</button>';
        }

        return '<div class="gp">' +
            '<span class="chip ' + status.chip + '">' + status.text + '</span>' +
            '<h3 class="gp__title">' + esc(group.name) + ' · ' + esc(group.time) + '</h3>' +
            '<p class="gp__text">' + esc(group.place) + '</p>' +
            '<p class="gp__text">' + group.have + ' из ' + group.total + ' · чат с ' + esc(group.chat) + '</p>' +
            (group.desc ? '<p class="gp__text gp__desc">' + esc(group.desc) + '</p>' : '') +
            button +
            '</div>';
    }

    function listInnerHtml(group) {
        var status = STATUS[group.status] || STATUS.open;
        return '<span class="result__row">' +
            '<span class="chip ' + status.chip + '">' + status.text + '</span>' +
            '<span class="result__time">' + esc(group.time) + '</span>' +
            '</span>' +
            '<span class="result__name">' + esc(group.name) + '</span>' +
            '<span class="result__text">' + esc(group.place) + '</span>' +
            '<span class="result__text">' + group.have + ' из ' + group.total + ' · чат с ' + esc(group.chat) + '</span>';
    }

    function createListItem(group) {
        var li = document.createElement('li');
        li.className = 'results__item';
        li.dataset.sport = group.sport;
        li.innerHTML = '<a data-group="' + group.id + '" class="result" href="#">' + listInnerHtml(group) + '</a>';
        return li;
    }

    // Список слева: сначала мои метки (новые сверху), потом остальные
    function renderResults() {
        var mine = GROUPS.filter(function (group) { return group.mine; }).reverse();
        var others = GROUPS.filter(function (group) { return !group.mine; });

        resultsEl.innerHTML = '';
        mine.concat(others).forEach(function (group) {
            resultsEl.appendChild(createListItem(group));
        });
    }

    function plural(number) {
        var last = number % 10;
        var lastTwo = number % 100;
        if (last === 1 && lastTwo !== 11) return 'группа';
        if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return 'группы';
        return 'групп';
    }

    function currentSport() {
        var checked = document.querySelector('input[name="sport"]:checked');
        return checked ? checked.value : 'all';
    }

    function currentPeriod() {
        var checked = document.querySelector('input[name="time"]:checked');
        return checked ? checked.value : 'all';
    }

    // Дата по Минску в виде YYYY-MM-DD: фильтры не зависят от часового пояса браузера
    function minskDate(value) {
        var date = new Date(value);

        try {
            var parts = new Intl.DateTimeFormat('en-GB', {
                timeZone: 'Europe/Minsk',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            }).formatToParts(date);

            var result = {};
            parts.forEach(function (part) {
                if (part.type !== 'literal') result[part.type] = part.value;
            });

            if (result.year && result.month && result.day) {
                return result.year + '-' + result.month + '-' + result.day;
            }
        } catch (error) {
            // ниже обычная локальная дата
        }

        return date.getFullYear() + '-' + D.pad(date.getMonth() + 1) + '-' + D.pad(date.getDate());
    }

    function matchesFilters(group) {
        var sport = currentSport();
        if (sport !== 'all' && group.sport !== sport) return false;

        var period = currentPeriod();
        if (period !== 'all') {
            var startsAt = new Date(group.startsAt);
            var now = new Date();

            if (period === 'now') {
                var difference = startsAt.getTime() - now.getTime();
                if (difference < 0 || difference > 2 * 60 * 60 * 1000) return false;
            } else if (period === 'today') {
                if (minskDate(startsAt) !== minskDate(now)) return false;
            } else if (period === 'tomorrow') {
                if (minskDate(startsAt) !== minskDate(Date.now() + 24 * 60 * 60 * 1000)) return false;
            }
        }

        if (searchEl) {
            var query = searchEl.value.trim().toLowerCase();
            if (query && (group.name + ' ' + group.place).toLowerCase().indexOf(query) === -1) {
                return false;
            }
        }

        return true;
    }

    // Прячет лишние карточки списка, обновляет счётчик и пустое состояние
    function updateList() {
        var shown = 0;

        resultsEl.querySelectorAll('.results__item').forEach(function (li) {
            var link = li.querySelector('.result');
            var group = link ? findGroup(Number(link.dataset.group)) : null;
            var visible = !!group && matchesFilters(group);
            li.hidden = !visible;
            if (visible) shown++;
        });

        countEl.textContent = shown ? 'Найдено ' + shown + ' ' + plural(shown) : '';
        countEl.hidden = !shown;
        emptyEl.hidden = shown > 0;
    }

    // Список и счётчик готовы сразу, не дожидаясь карты
    renderResults();
    updateList();

    function showError(text) {
        mapBox.innerHTML = '<p class="map__error">' + esc(text) + '</p>';
    }

    if (typeof L === 'undefined') {
        showError('Не удалось загрузить библиотеку карты. Проверьте, что папка vendor/leaflet на месте.');
        return;
    }

    function initMap() {
        map = L.map(mapBox, {
            center: [53.6778, 23.8295],
            zoom: 13,
            minZoom: 10,
            maxZoom: 19,
            zoomControl: false
        });

        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
        }).addTo(map);

        L.control.zoom({ position: 'bottomright' }).addTo(map);

        function setActive(id) {
            resultsEl.querySelectorAll('.result').forEach(function (link) {
                link.classList.toggle('result--active', Number(link.dataset.group) === id);
            });
        }

        function closePopup() {
            if (openedId === null) return;
            map.closePopup();
        }

        function iconFor(group) {
            var status = STATUS[group.status] || STATUS.open;
            return L.divIcon({
                className: 'sm-marker',
                html: '<button type="button" class="sm-pin ' + status.pin + '" aria-label="' +
                    esc(group.name + ', ' + group.time + ', ' + group.place) + '"></button>',
                iconSize: [34, 34],
                iconAnchor: [17, 17],
                popupAnchor: [0, -18]
            });
        }

        function addGroup(group) {
            var marker = L.marker(latLng(group), {
                icon: iconFor(group),
                keyboard: false,
                riseOnHover: true,
                title: group.name + ' · ' + group.time
            });

            marker.bindPopup(L.popup({
                className: 'sm-popup',
                closeButton: true,
                autoPanPadding: [24, 24],
                maxWidth: 300,
                minWidth: 240
            }).setContent(popupHtml(group)));

            marker.on('popupopen', function () {
                openedId = group.id;
                marker.setZIndexOffset(1000);
                setActive(group.id);
            });

            marker.on('popupclose', function () {
                marker.setZIndexOffset(0);
                if (openedId === group.id) {
                    openedId = null;
                    setActive(null);
                }
            });

            marker.addTo(map);
            items[group.id] = { group: group, marker: marker, onMap: true };
        }

        GROUPS.forEach(addGroup);

        // После изменения группы (вступили, создали) обновляем метку, карточку и строку списка
        function applyGroup(group) {
            var index = GROUPS.findIndex(function (item) { return item.id === group.id; });
            if (index === -1) GROUPS.push(group);
            else GROUPS[index] = group;

            var item = items[group.id];
            if (item) {
                item.group = group;
                item.marker.setIcon(iconFor(group));
                item.marker.setPopupContent(popupHtml(group));
            }

            var link = resultsEl.querySelector('.result[data-group="' + group.id + '"]');
            if (link) link.innerHTML = listInnerHtml(group);
        }

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') closePopup();
        });

        function fitVisible(animate) {
            var visible = GROUPS.filter(function (group) {
                return items[group.id] && items[group.id].onMap;
            });

            if (!visible.length) return;

            if (visible.length === 1) {
                map.setView(latLng(visible[0]), 15, { animate: !!animate });
                return;
            }

            map.fitBounds(L.latLngBounds(visible.map(latLng)), {
                padding: [40, 40],
                maxZoom: 15,
                animate: !!animate
            });
        }
        fitVisible(false);

        // Летим к группе и открываем её карточку
        function focusGroup(id) {
            var item = items[id];
            if (!item || !item.onMap) return;

            map.flyTo(latLng(item.group), 15, { duration: 0.5 });
            item.marker.openPopup();
        }

        // Ссылка из профиля: map.php#group-5 сразу показывает группу
        var hashMatch = /^#group-(\d+)$/.exec(location.hash);
        if (hashMatch) {
            var hashId = Number(hashMatch[1]);
            if (items[hashId]) {
                if (currentSport() !== 'all' || currentPeriod() !== 'all' || (searchEl && searchEl.value)) {
                    document.querySelector('input[name="sport"][value="all"]').checked = true;
                    document.querySelector('input[name="time"][value="all"]').checked = true;
                    if (searchEl) searchEl.value = '';
                    applyFilter();
                }
                focusGroup(hashId);
            }
        }

        // Клик по группе в списке (делегирование: работает и для новых карточек)
        resultsEl.addEventListener('click', function (event) {
            var link = event.target.closest('.result');
            if (!link) return;
            event.preventDefault();
            focusGroup(Number(link.dataset.group));
            // На телефоне карта над списком: возвращаем её в поле зрения
            mapBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });

        /* ===== Фильтры ===== */

        function applyFilter() {
            GROUPS.forEach(function (group) {
                var item = items[group.id];
                if (!item) return;

                var visible = matchesFilters(group);
                if (visible && !item.onMap) {
                    item.marker.addTo(map);
                    item.onMap = true;
                }
                if (!visible && item.onMap) {
                    item.marker.closePopup();
                    map.removeLayer(item.marker);
                    item.onMap = false;
                }
            });

            updateList();
        }

        function applyFilterAndFit() {
            closePopup();
            applyFilter();
            fitVisible(true);
        }

        document.querySelectorAll('input[name="sport"]').forEach(function (input) {
            input.addEventListener('change', applyFilterAndFit);
        });
        document.querySelectorAll('input[name="time"]').forEach(function (input) {
            input.addEventListener('change', applyFilterAndFit);
        });
        if (searchEl) {
            searchEl.addEventListener('input', applyFilter);
        }

        /* ===== Вступление в группу ===== */

        // Окно входа лежит в разметке ниже скрипта, поэтому ищем его в момент вызова
        function needLogin() {
            var dialog = document.getElementById('authDialog');
            if (dialog && !dialog.open) dialog.showModal();
        }

        mapBox.addEventListener('click', async function (event) {
            var button = event.target.closest('[data-join]');
            if (!button) return;
            if (!Store.user()) return needLogin();

            button.disabled = true;

            try {
                var data = await Store.join(Number(button.dataset.join));
                applyGroup(data.group);
                if (typeof window.showToast === 'function') {
                    window.showToast('Вы присоединились: ' + data.group.name + ', ' + data.group.time);
                }
            } catch (error) {
                if (typeof window.showToast === 'function') window.showToast(error.message);
                button.disabled = false;
            }
        });

        /* ===== Форма «Поставить метку» ===== */

        var markDialog = document.getElementById('markDialog');
        var markForm = document.getElementById('markForm');
        var markCoords = document.getElementById('markCoords');
        var markError = document.getElementById('markError');
        var markDesc = document.getElementById('markDesc');
        var markDescCount = document.getElementById('markDescCount');

        var pendingCoords = null;
        var press = { popupWasOpen: false, at: 0 };
        var clickTimer = null;

        // Текущее время по Минску: метка создаётся на сервере в этом часовом поясе
        function minskNow() {
            try {
                var parts = new Intl.DateTimeFormat('en-GB', {
                    timeZone: 'Europe/Minsk',
                    hour: '2-digit',
                    minute: '2-digit',
                    hourCycle: 'h23'
                }).formatToParts(new Date());

                var result = { hours: 0, minutes: 0 };
                parts.forEach(function (part) {
                    if (part.type === 'hour') result.hours = Number(part.value);
                    if (part.type === 'minute') result.minutes = Number(part.value);
                });
                return result;
            } catch (error) {
                var date = new Date();
                return { hours: date.getHours(), minutes: date.getMinutes() };
            }
        }

        function defaultTime() {
            var now = minskNow();
            var total = now.hours * 60 + now.minutes + 60;
            total = Math.ceil(total / 30) * 30 % 1440;
            return D.pad(Math.floor(total / 60)) + ':' + D.pad(total % 60);
        }

        function openMarkForm(coords) {
            if (!Store.user()) return needLogin();

            pendingCoords = coords;
            markForm.reset();
            markError.hidden = true;

            var sport = currentSport();
            var radio = markForm.querySelector(
                'input[name="markSport"][value="' + (sport === 'all' ? 'volleyball' : sport) + '"]'
            );
            radio.checked = true;

            markForm.elements.time.value = defaultTime();
            markCoords.textContent = 'Точка на карте: ' + coords[1].toFixed(4) + ', ' + coords[0].toFixed(4);
            markDescCount.textContent = '0 / 200';
            markDialog.showModal();
        }

        function showMarkError(text) {
            markError.textContent = text;
            markError.hidden = false;
        }

        // Клик по карте: ждём, не будет ли второго клика (двойной клик = приближение карты)
        function onMapClick(coords) {
            if (clickTimer) {
                clearTimeout(clickTimer);
                clickTimer = null;
                return;
            }

            clickTimer = setTimeout(function () {
                clickTimer = null;
                openMarkForm(coords);
            }, 260);
        }

        // Запоминаем, была ли открыта карточка: клик по карте в этот момент только закрывает её
        mapBox.addEventListener('pointerdown', function (event) {
            press.popupWasOpen = openedId !== null && !event.target.closest('.sm-marker, .leaflet-control');
            press.at = Date.now();
        }, true);

        map.on('click', function (event) {
            var popupWasOpen = press.popupWasOpen && Date.now() - press.at < 1000;
            press.popupWasOpen = false;

            if (popupWasOpen) return;
            if (!event.latlng) return;
            onMapClick([event.latlng.lng, event.latlng.lat]);
        });

        map.on('dblclick', function () {
            if (clickTimer) {
                clearTimeout(clickTimer);
                clickTimer = null;
            }
        });

        markDesc.addEventListener('input', function () {
            markDescCount.textContent = markDesc.value.length + ' / 200';
        });

        markDialog.addEventListener('click', function (event) {
            var clickedBackdrop = event.target === markDialog;
            var clickedClose = event.target.closest('[data-close]');
            if (clickedBackdrop || clickedClose) markDialog.close();
        });

        markDialog.addEventListener('close', function () {
            pendingCoords = null;
        });

        markForm.addEventListener('submit', async function (event) {
            event.preventDefault();
            if (!pendingCoords) return;

            var data = new FormData(markForm);
            var sport = data.get('markSport');
            var time = String(data.get('time') || '');
            var total = Number(data.get('total'));
            var place = String(data.get('place') || '').trim();
            var description = String(data.get('desc') || '').trim();

            if (!SPORTS[sport]) return showMarkError('Выберите активность.');
            if (!/^\d{2}:\d{2}$/.test(time)) return showMarkError('Укажите время встречи.');
            if (!Number.isInteger(total) || total < 2 || total > 30) {
                return showMarkError('Количество человек: от 2 до 30.');
            }

            var submitButton = markForm.querySelector('button[type="submit"]');
            if (submitButton) submitButton.disabled = true;

            try {
                var result = await Store.createGroup({
                    sport: sport,
                    time: time,
                    total: total,
                    place: place,
                    desc: description,
                    lat: pendingCoords[1],
                    lng: pendingCoords[0]
                });

                markDialog.close();
                placeGroup(result.group);
            } catch (error) {
                showMarkError(error.message);
            } finally {
                if (submitButton) submitButton.disabled = false;
            }
        });

        // Новая метка: на карту, в список и сразу показываем её
        function placeGroup(group) {
            GROUPS.push(group);
            addGroup(group);
            resultsEl.insertBefore(createListItem(group), resultsEl.firstChild);

            // Сбрасываем фильтры, чтобы новая метка точно была видна
            var sportAll = document.querySelector('input[name="sport"][value="all"]');
            var timeAll = document.querySelector('input[name="time"][value="all"]');
            if (sportAll) sportAll.checked = true;
            if (timeAll) timeAll.checked = true;
            if (searchEl) searchEl.value = '';

            applyFilter();
            focusGroup(group.id);

            if (typeof window.showToast === 'function') {
                window.showToast('Метка поставлена');
            }
        }
    }

    try {
        initMap();
    } catch (error) {
        console.error(error);
        showError('Карта не запустилась. Обновите страницу и проверьте интернет.');
    }
})();
