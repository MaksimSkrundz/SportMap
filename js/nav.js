// Общее для всех страниц: закрывать бургер-меню после клика по пункту
(function () {
    'use strict';

    var burger = document.getElementById('burger');
    if (!burger) return;

    document.querySelectorAll('.nav a').forEach(function (link) {
        link.addEventListener('click', function () {
            burger.checked = false;
        });
    });
})();
