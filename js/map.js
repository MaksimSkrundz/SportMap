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

    var GRODNO = [23.8295, 53.6778]; // долгота, широта

    /* ===== Данные: чужие группы + мои метки + мои вступления ===== */

    var GROUPS = D.BASE_GROUPS.map(function (g) { return Object.assign({}, g); });

    Store.marks().forEach(function (m) {
        GROUPS.push(Object.assign({}, m, { mine: true }));
    });

    var joinedIds = Store.joined();
    GROUPS.forEach(function (g) {
        if (!g.mine && joinedIds.indexOf(g.id) !== -1) {
            g.have += 1;
            g.joined = true;
        }
        g.status = D.statusFor(g.have, g.total);
    });

    var nextId = GROUPS.reduce(function (max, g) { return Math.max(max, g.id); }, 0) + 1;

    function lngLat(g) { return [g.lng, g.lat]; } // Берёт группу и возвращает пару координат в нужном Яндексу порядке

    function findGroup(id) {
        for (var i = 0; i < GROUPS.length; i++) {
            if (GROUPS[i].id === id) return GROUPS[i];
        }
        return null;
    }

    /* ===== Разметка карточек ===== */

    function popupHtml(g) {
        var st = STATUS[g.status];
        var button;
        if (g.mine || g.joined) {
            button = '<span class="btn gp__btn gp__btn--full">Вы в группе</span>';
        } else if (g.status === 'full') {
            button = '<span class="btn gp__btn gp__btn--full">Группа набрана</span>';
        } else {
            button = '<button class="btn btn--primary gp__btn" type="button" data-join="' + g.id + '">Присоединиться</button>';
        }
        return '<div class="gp">' +
            '<span class="chip ' + st.chip + '">' + st.text + '</span>' +
            '<h3 class="gp__title">' + esc(g.name) + ' · ' + esc(g.time) + '</h3>' +
            '<p class="gp__text">' + esc(g.place) + '</p>' +
            '<p class="gp__text">' + g.have + ' из ' + g.total + ' · чат с ' + esc(g.chat) + '</p>' +
            (g.desc ? '<p class="gp__text gp__desc">' + esc(g.desc) + '</p>' : '') +
            button +
            '</div>';
    }

    function listInnerHtml(g) {
        var st = STATUS[g.status];
        return '<span class="result__row">' +
            '<span class="chip ' + st.chip + '">' + st.text + '</span>' +
            '<span class="result__time">' + esc(g.time) + '</span>' +
            '</span>' +
            '<span class="result__name">' + esc(g.name) + '</span>' +
            '<span class="result__text">' + esc(g.place) + '</span>' +
            '<span class="result__text">' + g.have + ' из ' + g.total + ' · чат с ' + esc(g.chat) + '</span>';
    }

    function createListItem(g) {
        var li = document.createElement('li');
        li.className = 'results__item';
        li.dataset.sport = g.sport;
        li.innerHTML = '<a data-group="' + g.id + '" class="result" href="#">' + listInnerHtml(g) + '</a>';
        return li;
    }

    // Список слева: сначала мои метки (новые сверху), потом остальные
    function renderResults() {
        var mine = GROUPS.filter(function (g) { return g.mine; }).reverse();
        var others = GROUPS.filter(function (g) { return !g.mine; });
        resultsEl.innerHTML = '';
        mine.concat(others).forEach(function (g) { resultsEl.appendChild(createListItem(g)); });
    }

    function plural(n) {
        var n10 = n % 10, n100 = n % 100;
        if (n10 === 1 && n100 !== 11) return 'группа';
        if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return 'группы';
        return 'групп';
    }

    function currentSport() {
        var checked = document.querySelector('input[name="sport"]:checked');
        return checked ? checked.value : 'all';
    }

    // Прячет лишние карточки списка, обновляет счётчик и пустое состояние
    function updateList(sport) {
        var shown = 0;
        resultsEl.querySelectorAll('.results__item').forEach(function (li) {
            var visible = sport === 'all' || li.dataset.sport === sport;
            li.hidden = !visible;
            if (visible) shown++;
        });
        countEl.textContent = shown ? 'Найдено ' + shown + ' ' + plural(shown) : '';
        countEl.hidden = !shown;
        emptyEl.hidden = shown > 0;
    }

    // Список и счётчик готовы сразу, не дожидаясь карты
    renderResults();
    updateList(currentSport());

    function showError(text) {
        mapBox.innerHTML = '<p class="map__error">' + text + '</p>';
    }

    if (typeof ymaps3 === 'undefined') {
        showError('Не удалось загрузить Яндекс Карты...');
        return;
    }

    async function initMap() {
        await ymaps3.ready;

        var YMap = ymaps3.YMap;
        var YMapDefaultSchemeLayer = ymaps3.YMapDefaultSchemeLayer;     // сама карта (схема)
        var YMapDefaultFeaturesLayer = ymaps3.YMapDefaultFeaturesLayer; // слой для меток
        var YMapMarker = ymaps3.YMapMarker;
        var YMapControls = ymaps3.YMapControls;
        var YMapListener = ymaps3.YMapListener;

        var map = new YMap(
            mapBox,
            { location: { center: GRODNO, zoom: 13 } },
            [new YMapDefaultSchemeLayer({}), new YMapDefaultFeaturesLayer({})]
        );

        // Курсор «сжатая рука» на время перетаскивания карты (стили — в css/map.css)
        mapBox.addEventListener('pointerdown', function (e) {
            if (e.button !== 0) return;
            if (e.target.closest('.ymarker, button, a, [role="button"]')) return;
            mapBox.classList.add('is-dragging');
        });
        ['pointerup', 'pointercancel', 'blur'].forEach(function (name) {
            window.addEventListener(name, function () {
                mapBox.classList.remove('is-dragging');
            });
        });

        try {
            ymaps3.import.registerCdn('https://cdn.jsdelivr.net/npm/{package}',
                ['@yandex/ymaps3-default-ui-theme@0.0']);
            var ui = await ymaps3.import('@yandex/ymaps3-default-ui-theme');
            map.addChild(new YMapControls({ position: 'right' }).addChild(new ui.YMapZoomControl({})));
        } catch (e) {
            console.warn('Кнопки масштаба не загрузились:', e);
        }

        var items = {};
        var openedId = null;

        function setActive(id) {
            resultsEl.querySelectorAll('.result').forEach(function (link) {
                link.classList.toggle('result--active', Number(link.dataset.group) === id);
            });
        }

        function closePopup() {
            if (openedId === null) return;
            var item = items[openedId];
            item.popup.hidden = true;
            item.marker.update({ zIndex: 1 });
            openedId = null;
            setActive(null);
        }

        function keepInside(popup) {
            popup.style.transform = '';
            popup.style.setProperty('--shift', '0px');
            popup.classList.remove('ypopup--below');

            var box = mapBox.getBoundingClientRect();
            var rect = popup.getBoundingClientRect();
            var gap = 8;

            if (rect.top < box.top + gap) {
                popup.classList.add('ypopup--below');
            }
            var dx = 0;
            if (rect.left < box.left + gap) dx = box.left + gap - rect.left;
            else if (rect.right > box.right - gap) dx = box.right - gap - rect.right;
            if (dx) {
                popup.style.transform = 'translateX(calc(-50% + ' + dx + 'px))';
                popup.style.setProperty('--shift', dx + 'px');
            }
        }

        function openPopup(id) {
            if (openedId === id) return;
            closePopup();
            var item = items[id];
            item.popup.hidden = false;
            keepInside(item.popup);
            item.marker.update({ zIndex: 2000 });
            openedId = id;
            setActive(id);
        }

        function fillPopup(popup, g) {
            popup.innerHTML = popupHtml(g) +
                '<button class="ypopup__close" type="button" aria-label="Закрыть">&times;</button>';
            popup.querySelector('.ypopup__close').addEventListener('click', closePopup);
        }

        // Создаёт на карте метку для группы
        function addGroup(g) {
            var root = document.createElement('div');
            root.className = 'ymarker';

            var pin = document.createElement('button');
            pin.type = 'button';
            pin.className = 'ypin ' + STATUS[g.status].pin;
            pin.setAttribute('aria-label', g.name + ', ' + g.time + ', ' + g.place);

            var popup = document.createElement('div');
            popup.className = 'ypopup';
            popup.hidden = true;
            fillPopup(popup, g);

            root.appendChild(pin);
            root.appendChild(popup);

            pin.addEventListener('click', function () {
                if (openedId === g.id) closePopup(); else openPopup(g.id);
            });

            var marker = new YMapMarker({ coordinates: lngLat(g), zIndex: 1 }, root);
            map.addChild(marker);
            items[g.id] = { group: g, marker: marker, pin: pin, popup: popup, onMap: true };
        }

        GROUPS.forEach(addGroup);

        // После изменения группы (вступили) обновляем метку, карточку и строку списка
        function refreshGroup(g) {
            g.status = D.statusFor(g.have, g.total);
            var item = items[g.id];
            item.pin.className = 'ypin ' + STATUS[g.status].pin;
            fillPopup(item.popup, g);
            var link = resultsEl.querySelector('.result[data-group="' + g.id + '"]');
            if (link) link.innerHTML = listInnerHtml(g);
        }

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') closePopup();
        });

        mapBox.addEventListener('click', function (event) {
            if (!event.target.closest('.ymarker')) closePopup();
        });

        function fitVisible() {
            var visible = GROUPS.filter(function (g) { return items[g.id].onMap; });
            if (!visible.length) return;

            if (visible.length === 1) {
                map.setLocation({ center: lngLat(visible[0]), zoom: 15, duration: 400 });
                return;
            }
            var lngs = visible.map(function (g) { return g.lng; });
            var lats = visible.map(function (g) { return g.lat; });
            var minLng = Math.min.apply(null, lngs), maxLng = Math.max.apply(null, lngs);
            var minLat = Math.min.apply(null, lats), maxLat = Math.max.apply(null, lats);
            var padLng = Math.max((maxLng - minLng) * 0.3, 0.004);
            var padLat = Math.max((maxLat - minLat) * 0.3, 0.003);
            map.setLocation({
                bounds: [[minLng - padLng, minLat - padLat], [maxLng + padLng, maxLat + padLat]],
                duration: 400
            });
        }
        fitVisible();

        // Летим к группе и открываем её карточку
        function focusGroup(id) {
            var FLY_MS = 600;

            map.setLocation({ center: lngLat(items[id].group), zoom: 15, duration: FLY_MS });
            openPopup(id);

            // Пока карта едет, сдвиг карточки считать рано: сбрасываем и считаем заново, когда доехали
            var popup = items[id].popup;
            popup.style.transform = '';
            popup.style.setProperty('--shift', '0px');
            popup.classList.remove('ypopup--below');

            setTimeout(function () {
                if (openedId === id) keepInside(popup);
            }, FLY_MS + 100);
        }

        // Ссылка из профиля: map.html#group-5 сразу показывает группу
        var hashMatch = /^#group-(\d+)$/.exec(location.hash);
        if (hashMatch && items[Number(hashMatch[1])]) {
            var hashId = Number(hashMatch[1]);
            if (currentSport() !== 'all' && currentSport() !== items[hashId].group.sport) {
                document.querySelector('input[name="sport"][value="all"]').checked = true;
                applyFilter('all');
            }
            focusGroup(hashId);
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

        /* ===== Фильтр по виду спорта ===== */

        // Показывает/прячет метки и карточки списка (карту не двигает)
        function applyFilter(sport) {
            GROUPS.forEach(function (g) {
                var item = items[g.id];
                var visible = sport === 'all' || g.sport === sport;
                if (visible && !item.onMap) { map.addChild(item.marker); item.onMap = true; }
                if (!visible && item.onMap) { map.removeChild(item.marker); item.onMap = false; }
            });
            updateList(sport);
        }

        function applySportFilter(sport) {
            closePopup();
            applyFilter(sport);
            fitVisible();
        }

        document.querySelectorAll('input[name="sport"]').forEach(function (input) {
            input.addEventListener('change', function () { applySportFilter(input.value); });
        });

        /* ===== Вступление в группу ===== */

        // Окно входа лежит в разметке ниже скрипта, поэтому ищем его в момент вызова
        function needLogin() {
            var dialog = document.getElementById('authDialog');
            if (dialog && !dialog.open) dialog.showModal();
        }

        mapBox.addEventListener('click', function (event) {
            var btn = event.target.closest('[data-join]');
            if (!btn) return;
            if (!Store.user()) return needLogin();

            var g = findGroup(Number(btn.dataset.join));
            if (!g || g.mine || g.joined || g.status === 'full') return;

            g.have += 1;
            g.joined = true;
            Store.join(g.id);
            refreshGroup(g);
            if (openedId === g.id) keepInside(items[g.id].popup);
            if (typeof window.showToast === 'function') {
                window.showToast('Вы присоединились: ' + g.name + ', ' + g.time);
            }
        });

        /* ===== Форма «Поставить метку» ===== */

        var markDialog = document.getElementById('markDialog');
        var markForm = document.getElementById('markForm');
        var markCoords = document.getElementById('markCoords');
        var markError = document.getElementById('markError');
        var markDesc = document.getElementById('markDesc');
        var markDescCount = document.getElementById('markDescCount');

        var pendingCoords = null;        // [lng, lat], откуда пришёл клик
        var press = { onMarker: false, popupWasOpen: false };
        var clickTimer = null;

        // Время по умолчанию: ближайшие полчаса через час
        function defaultTime() {
            var d = new Date(Date.now() + 60 * 60000);
            var m = d.getMinutes() < 30 ? 30 : 60;
            d.setMinutes(m, 0, 0);
            return D.pad(d.getHours()) + ':' + D.pad(d.getMinutes());
        }

        function openMarkForm(coords) {
            // Ставить метки могут только вошедшие
            if (!Store.user()) return needLogin();

            pendingCoords = coords;
            markForm.reset();
            markError.hidden = true;

            var sport = currentSport();
            var radio = markForm.querySelector('input[name="markSport"][value="' + (sport === 'all' ? 'volleyball' : sport) + '"]');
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

        // Запоминаем, куда нажали: по метке или при открытой карточке форму открывать не нужно
        mapBox.addEventListener('pointerdown', function (e) {
            press.onMarker = !!e.target.closest('.ymarker');
            press.popupWasOpen = openedId !== null;
        }, true);

        map.addChild(new YMapListener({
            layer: 'any',
            onClick: function (object, event) {
                if (press.onMarker || press.popupWasOpen) return;
                if (!event || !event.coordinates) return;
                onMapClick(event.coordinates);
            }
        }));

        markDesc.addEventListener('input', function () {
            markDescCount.textContent = markDesc.value.length + ' / 200';
        });

        markDialog.addEventListener('click', function (event) {
            var clickedBackdrop = event.target === markDialog;
            var clickedClose = event.target.closest('[data-close]');
            if (clickedBackdrop || clickedClose) markDialog.close();
        });

        markDialog.addEventListener('close', function () { pendingCoords = null; });

        markForm.addEventListener('submit', function (event) {
            event.preventDefault();
            if (!pendingCoords) return;

            var data = new FormData(markForm);
            var sport = data.get('markSport');
            var time = String(data.get('time') || '');
            var total = Number(data.get('total'));
            var place = String(data.get('place') || '').trim();
            var desc = String(data.get('desc') || '').trim();

            if (!SPORTS[sport]) return showMarkError('Выберите активность.');
            if (!/^\d{2}:\d{2}$/.test(time)) return showMarkError('Укажите время встречи.');
            if (!Number.isInteger(total) || total < 2 || total > 30) {
                return showMarkError('Количество человек: от 2 до 30.');
            }

            var g = {
                id: nextId++,
                sport: sport,
                name: SPORTS[sport],
                time: time,
                place: place || 'Место на карте',
                desc: desc,
                have: 1, // вы уже в группе
                total: total,
                status: D.statusFor(1, total),
                chat: D.chatTime(time),
                lat: pendingCoords[1],
                lng: pendingCoords[0],
                mine: true
            };

            markDialog.close();
            placeGroup(g);
        });

        // Новая метка: на карту, в список, в хранилище, и сразу показываем её
        function placeGroup(g) {
            GROUPS.push(g);
            Store.addMark({
                id: g.id, sport: g.sport, name: g.name, time: g.time, place: g.place, desc: g.desc,
                have: g.have, total: g.total, chat: g.chat, lat: g.lat, lng: g.lng
            });
            addGroup(g);
            resultsEl.insertBefore(createListItem(g), resultsEl.firstChild);

            // Если включён фильтр другого вида спорта, метку бы не было видно: сбрасываем на «Все»
            var sport = currentSport();
            if (sport !== 'all' && sport !== g.sport) {
                document.querySelector('input[name="sport"][value="all"]').checked = true;
                applyFilter('all');
            } else {
                applyFilter(sport);
            }

            focusGroup(g.id);
            if (typeof window.showToast === 'function') window.showToast('Метка поставлена');
        }
    }

    initMap().catch(function (error) {
        console.error(error);
        showError('Карта не запустилась. Откройте консоль (F12): там будет причина, чаще всего это ключ.');
    });
})();
