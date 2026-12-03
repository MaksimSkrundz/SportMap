<?php
declare(strict_types=1);

require __DIR__ . '/includes/config.php';

$user = current_user();

$pageTitle = 'Чаты - Найди партнёра';
$active = 'chats';
$pageClass = 'page--chats';
$styles = ['css/chats.css'];

require __DIR__ . '/includes/head.php';
require __DIR__ . '/includes/header.php';
?>
<main class="main chats" id="chats">
    <aside class="chats__list" aria-label="Список чатов">
        <h1 class="chats__title">Чаты</h1>
        <p class="chats__lead">Чат группы открывается за 2 часа до встречи и закрывается, когда игра начинается.</p>

        <ul class="chat-list" id="chatList"></ul>

        <div class="chats__empty" id="chatsEmpty" hidden>
            <p class="chats__empty-title" id="chatsEmptyTitle">Пока нет чатов</p>
            <p class="chats__empty-text" id="chatsEmptyText">Присоединитесь к группе на карте, и её чат появится здесь.</p>
            <a class="btn btn--primary" id="chatsEmptyLink" href="<?= url('map.php') ?>">Открыть карту</a>
        </div>
    </aside>

    <section class="conv" id="conv" aria-label="Переписка" hidden>
        <header class="conv__head">
            <button class="conv__back" type="button" id="convBack" aria-label="Назад к списку чатов">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
                    stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M15 5l-7 7 7 7"></path>
                </svg>
            </button>
            <div class="conv__info">
                <h2 class="conv__title" id="convTitle"></h2>
                <p class="conv__meta" id="convMeta"></p>
            </div>
            <div class="timer" id="convTimer">
                <span class="timer__label" id="timerLabel"></span>
                <span class="timer__value" id="timerValue"></span>
            </div>
        </header>

        <div class="conv__messages" id="convMessages" role="log" aria-live="polite"></div>

        <p class="conv__notice" id="convNotice" hidden></p>

        <form class="conv__form" id="convForm" action="#" method="post" autocomplete="off">
            <input class="field__control" id="convInput" name="message" type="text" maxlength="300"
                placeholder="Напишите сообщение" aria-label="Сообщение">
            <button class="btn btn--primary" type="submit" id="convSend">Отправить</button>
        </form>
    </section>

    <div class="conv conv--placeholder" id="convPlaceholder" hidden>
        <p>Выберите чат слева</p>
    </div>
</main>

<?php
$scripts = ['js/chats.js'];
$showFooter = false;
require __DIR__ . '/includes/footer.php';
