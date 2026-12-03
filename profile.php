<?php
declare(strict_types=1);

require __DIR__ . '/includes/config.php';

$user = current_user();
if ($user === null) {
    header('Location: ' . url('login.php'));
    exit;
}

$pageTitle = 'Профиль - Найди партнёра';
$active = 'profile';
$styles = ['css/profile.css'];

require __DIR__ . '/includes/head.php';
require __DIR__ . '/includes/header.php';
?>
<main class="main profile" id="profile" hidden>
    <section class="profile__top" aria-label="Профиль">
        <div class="profile__card">
            <span class="avatar" id="avatar" aria-hidden="true"></span>
            <div class="profile__who">
                <h1 class="profile__name" id="profileName"><?= e($user['name']) ?></h1>
                <p class="profile__email" id="profileEmail"><?= e($user['email']) ?></p>
            </div>
            <button class="btn btn--outline" type="button" id="logoutBtn">Выйти</button>
        </div>
        <ul class="stats">
            <li class="stat"><span class="stat__num" id="statMarks">0</span><span class="stat__label">Мои метки</span></li>
            <li class="stat"><span class="stat__num" id="statGroups">0</span><span class="stat__label">Мои группы</span></li>
        </ul>
    </section>

    <section class="plist" aria-labelledby="marksTitle">
        <h2 class="plist__title" id="marksTitle">Мои метки</h2>
        <ul class="plist__items" id="marksList"></ul>
        <div class="pempty" id="marksEmpty" hidden>
            <p class="pempty__title">Вы ещё не ставили меток</p>
            <p class="pempty__text">Откройте карту и кликните в нужном месте, чтобы собрать группу для игры.</p>
            <a class="btn btn--primary" href="<?= url('map.php') ?>">Открыть карту</a>
        </div>
    </section>

    <section class="plist" aria-labelledby="groupsTitle">
        <h2 class="plist__title" id="groupsTitle">Мои группы</h2>
        <ul class="plist__items" id="groupsList"></ul>
        <div class="pempty" id="groupsEmpty" hidden>
            <p class="pempty__title">Вы пока не в группах</p>
            <p class="pempty__text">Присоединитесь к группе на карте, и она появится здесь.</p>
            <a class="btn btn--primary" href="<?= url('map.php') ?>">Найти группу</a>
        </div>
    </section>
</main>

<?php
$scripts = ['js/data.js', 'js/profile.js'];
$showFooter = true;
require __DIR__ . '/includes/footer.php';
