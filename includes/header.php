<?php
declare(strict_types=1);

$active = $active ?? '';
$pageClass = $pageClass ?? '';
$user = current_user();
?>
<div class="page <?= e($pageClass) ?>">
    <header class="header">
        <a class="logo" href="<?= url('index.php') ?>" aria-label="Найди партнёра">
            <svg class="logo__mark" viewBox="0 0 52 52" width="36" height="36" aria-hidden="true">
                <path class="logo__pin" d="M26 2C14 2 6 11 6 22c0 13 20 28 20 28s20-15 20-28C46 11 38 2 26 2z"></path>
                <circle class="logo__hole" cx="26" cy="22" r="11"></circle>
                <circle class="logo__dot" cx="26" cy="22" r="5"></circle>
            </svg>
            <span class="logo__text">Найди партнёра</span>
        </a>

        <input class="burger__input" type="checkbox" id="burger" aria-label="Открыть меню">
        <label class="burger" for="burger">
            <span class="burger__line"></span>
            <span class="burger__line"></span>
            <span class="burger__line"></span>
        </label>

        <nav class="nav">
            <a class="nav__link <?= $active === 'map' ? 'nav__link--active' : '' ?>"
               href="<?= url('map.php') ?>"<?= $active === 'map' ? ' aria-current="page"' : '' ?>>Карта</a>
            <a class="nav__link <?= $active === 'chats' ? 'nav__link--active' : '' ?>"
               href="<?= url('chats.php') ?>"<?= $active === 'chats' ? ' aria-current="page"' : '' ?>>Чаты</a>
            <a class="nav__link" href="<?= url('index.php') ?>#groups">Группы сегодня</a>
            <a class="nav__link" href="<?= url('index.php') ?>#how">Как это работает</a>
        </nav>

        <div class="auth">
            <?php if ($user === null): ?>
                <a class="btn btn--outline" href="<?= url('login.php') ?>">Войти</a>
                <a class="btn btn--primary" href="<?= url('register.php') ?>">Регистрация</a>
            <?php endif; ?>
            <button class="user <?= $user === null ? '' : 'user--active' ?>" type="button" id="userBtn"
                    <?= $user === null ? 'aria-haspopup="dialog" aria-controls="authDialog"' : '' ?>
                    aria-label="<?= $user === null ? 'Личный кабинет' : 'Профиль: ' . e($user['name']) ?>"
                    title="<?= $user === null ? 'Личный кабинет' : e($user['name']) ?>">
                <?php if ($user === null): ?>
                    <svg class="user__icon" viewBox="0 0 24 24" width="22" height="22" fill="none"
                        stroke="currentColor" stroke-width="2" stroke-linecap="round"
                        stroke-linejoin="round" aria-hidden="true">
                        <circle cx="12" cy="8" r="4"></circle>
                        <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"></path>
                    </svg>
                <?php else: ?>
                    <span class="user__initials"><?= e(initials($user['name'])) ?></span>
                <?php endif; ?>
            </button>
        </div>
    </header>
