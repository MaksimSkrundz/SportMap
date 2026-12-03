<?php
declare(strict_types=1);

require __DIR__ . '/includes/config.php';

http_response_code(404);

$pageTitle = 'Страница не найдена - Найди партнёра';

require __DIR__ . '/includes/head.php';
?>
<main class="notfound">
    <img class="notfound__logo" src="<?= asset('img/logo.svg') ?>" alt="" width="72" height="72">
    <p class="notfound__code">404</p>
    <h1 class="notfound__title">Такой страницы нет</h1>
    <p class="notfound__text">
        Возможно, ссылка устарела или в адресе опечатка. Вернитесь на главную или откройте карту.
    </p>
    <div class="notfound__actions">
        <a class="btn btn--primary btn--lg" href="<?= url('index.php') ?>">На главную</a>
        <a class="btn btn--outline btn--lg" href="<?= url('map.php') ?>">Открыть карту</a>
    </div>
</main>
</body>
</html>
