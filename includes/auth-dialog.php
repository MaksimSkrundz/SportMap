<?php
declare(strict_types=1);
?>
<dialog class="auth-dialog" id="authDialog" aria-labelledby="authDialogTitle">
    <div class="auth-dialog__card">
        <button class="auth-dialog__close" type="button" aria-label="Закрыть" data-close>&times;</button>
        <img class="auth-dialog__logo" src="<?= asset('img/logo.svg') ?>" alt="" width="72" height="72">
        <h2 class="auth-dialog__title" id="authDialogTitle">Найди партнёра</h2>
        <p class="auth-dialog__text">
            Войдите или зарегистрируйтесь, чтобы ставить метки на карте Гродно,
            присоединяться к группам и общаться в чате.
        </p>
        <div class="auth-dialog__actions">
            <a class="btn btn--primary btn--lg" href="<?= url('login.php') ?>">Войти</a>
            <a class="btn btn--outline btn--lg" href="<?= url('register.php') ?>">Регистрация</a>
        </div>
    </div>
</dialog>
