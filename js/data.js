// Общие данные и мелкие функции для карты и профиля.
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
        open: { text: 'Набирается', chip: 'chip--soft', pin: 'sm-pin--primary' },
        soon: { text: 'Нужен 1 игрок', chip: 'chip--amber', pin: 'sm-pin--accent' },
        full: { text: 'Набрано', chip: 'chip--full', pin: 'sm-pin--full' }
    };

    // Всё, что вводит пользователь, перед вставкой в HTML экранируем
    function esc(value) {
        return String(value).replace(/[&<>"']/g, function (character) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
        });
    }

    function pad(number) {
        return number < 10 ? '0' + number : String(number);
    }

    function statusFor(have, total) {
        if (have >= total) return 'full';
        if (total - have === 1) return 'soon';
        return 'open';
    }

    function chatTime(time) {
        var parts = String(time).split(':');
        var minutes = (Number(parts[0]) * 60 + Number(parts[1]) - 120 + 1440) % 1440;
        return pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60);
    }

    window.SportData = {
        SPORTS: SPORTS,
        STATUS: STATUS,
        esc: esc,
        pad: pad,
        statusFor: statusFor,
        chatTime: chatTime
    };
})();
