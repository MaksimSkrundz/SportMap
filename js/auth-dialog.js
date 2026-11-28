const authDialog = document.getElementById('authDialog');

document.addEventListener('click', function (event) {
    const trigger = event.target.closest('#userBtn, [data-open-auth]');
    if (!trigger) return;

    // Уже вошли: иконка ведёт в профиль, «Присоединиться» на главной — на карту
    if (window.SportStore && window.SportStore.user()) {
        window.location.href = trigger.id === 'userBtn' ? 'profile.html' : 'map.html';
        return;
    }

    authDialog.showModal();
});

authDialog.addEventListener('click', function (event) {
    const clickedBackdrop = event.target === authDialog;
    const clickedCross = event.target.closest('[data-close]');
    if (clickedBackdrop || clickedCross) {
        authDialog.close();
    }
});
