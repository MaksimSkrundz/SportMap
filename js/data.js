// Общие данные и мелкие функции (подключается на карте и в профиле).
// Когда появится PHP/база, GROUPS придут с сервера, а этот файл останется только с хелперами.
(function () {
    'use strict';

    var SPORTS = {
        volleyball: 'Волейбол',
        basketball: 'Баскетбол',
        football: 'Футбол',
        tennis: 'Теннис',
        badminton: 'Бадминтон'
    };

    var STATUS = {
        open: { text: 'Набирается', chip: 'chip--soft', pin: 'ypin--primary' },
        soon: { text: 'Нужен 1 игрок', chip: 'chip--amber', pin: 'ypin--accent' },
        full: { text: 'Набрано', chip: 'chip--full', pin: 'ypin--full' }
    };

    // Примерные группы (чужие метки)
    var BASE_GROUPS = [
        { id: 1, sport: 'volleyball', name: 'Волейбол', time: '18:00', place: 'Парк Жилибера',
          have: 3, total: 6, chat: '16:00', lat: 53.6692, lng: 23.8236 },
        { id: 2, sport: 'badminton', name: 'Бадминтон', time: '19:30', place: 'Спорткомплекс в центре',
          have: 1, total: 2, chat: '17:30', lat: 53.6781, lng: 23.8295 },
        { id: 3, sport: 'basketball', name: 'Баскетбол', time: '20:00', place: 'Площадка у ЦСК «Неман»',
          have: 4, total: 10, chat: '18:00', lat: 53.6742, lng: 23.8418 },
        { id: 4, sport: 'tennis', name: 'Теннис', time: '21:00', place: 'Корты на Фолюш',
          have: 4, total: 4, chat: '19:00', lat: 53.6650, lng: 23.8350 }
    ];

    // Всё, что вводит пользователь, перед вставкой в HTML экранируем
    function esc(value) {
        return String(value).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function pad(n) { return n < 10 ? '0' + n : String(n); }

    // Статус группы по тому, сколько человек уже есть
    function statusFor(have, total) {
        if (have >= total) return 'full';
        if (total - have === 1) return 'soon';
        return 'open';
    }

    // Чат открывается за 2 часа до встречи: '18:00' -> '16:00'
    function chatTime(time) {
        var parts = time.split(':');
        var minutes = (Number(parts[0]) * 60 + Number(parts[1]) - 120 + 1440) % 1440;
        return pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60);
    }

    window.SportData = {
        SPORTS: SPORTS,
        STATUS: STATUS,
        BASE_GROUPS: BASE_GROUPS,
        esc: esc,
        pad: pad,
        statusFor: statusFor,
        chatTime: chatTime
    };
})();
