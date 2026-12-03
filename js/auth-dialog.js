(function () {
    'use strict';

    var authDialog = document.getElementById('authDialog');
    if (!authDialog) return;

    document.addEventListener('click', function (event) {
        var trigger = event.target.closest('#userBtn, [data-open-auth]');
        if (!trigger) return;

        // Уже вошли: иконка ведёт в профиль, «Присоединиться» — к конкретной группе на карте
        if (window.SportStore && window.SportStore.user()) {
            var href = trigger.id === 'userBtn'
                ? window.SportStore.url('profile.php')
                : (trigger.dataset.href || window.SportStore.url('map.php'));
            window.location.href = href;
            return;
        }

        // Гость нажал «Присоединиться» на главной: после входа вернём его к этой группе
        if (trigger.dataset.href && window.SportStore) {
            window.SportStore.setReturn(trigger.dataset.href);
        }

        authDialog.showModal();
    });

    authDialog.addEventListener('click', function (event) {
        var clickedBackdrop = event.target === authDialog;
        var clickedClose = event.target.closest('[data-close]');
        if (clickedBackdrop || clickedClose) {
            authDialog.close();
        }
    });
})();
