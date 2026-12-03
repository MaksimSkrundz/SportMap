<?php
declare(strict_types=1);

require __DIR__ . '/includes/config.php';

$user = current_user();
$groups = fetch_groups($user['id'] ?? null, 'home', 3);

$pageTitle = 'Найди партнёра - Гродно';
$active = '';

require __DIR__ . '/includes/head.php';
require __DIR__ . '/includes/header.php';
?>
<main class="main">
    <section class="hero">
        <div class="hero__text">
            <span class="chip chip--soft">Гродно · сегодня</span>
            <h1 class="hero__title">Найди партнёра для игры уже сегодня</h1>
            <p class="hero__lead">
                Поставь метку на карте: «волейбол в 18:00» или «шахматы в коворкинге».
                Мы соберём людей рядом в группу и откроем мини-чат за 2 часа до встречи.
            </p>

            <ul class="sports">
                <li class="sports__item">Волейбол</li>
                <li class="sports__item">Баскетбол</li>
                <li class="sports__item">Футбол</li>
                <li class="sports__item">Теннис</li>
                <li class="sports__item">Бадминтон</li>
            </ul>

            <div class="hero__actions">
                <a class="btn btn--primary btn--lg" href="<?= url('map.php') ?>">Открыть карту</a>
            </div>
        </div>

        <div class="hero__map">
            <div class="map">
                <img class="map__img" src="<?= asset('img/map.jpg') ?>" alt="" width="1296" height="672">

                <div class="pin pin--1" aria-hidden="true">
                    <span class="pin__label">Волейбол · 18:00<br><small>3 из 6 · Арка желаний</small></span>
                    <span class="pin__dot"></span>
                </div>
                <div class="pin pin--2" aria-hidden="true">
                    <span class="pin__label">Шахматы · 19:30<br><small>1 из 2 · Коворкинг</small></span>
                    <span class="pin__dot pin__dot--amber"></span>
                </div>
                <div class="pin pin--3" aria-hidden="true">
                    <span class="pin__label">Баскетбол · 20:00<br><small>4 из 10 · Неман</small></span>
                    <span class="pin__dot"></span>
                </div>
                <div class="pin pin--4" aria-hidden="true">
                    <span class="pin__label">Теннис · 21:00<br><small>4 из 4 · Корты</small></span>
                    <span class="pin__dot pin__dot--full"></span>
                </div>

                <div class="map__chat">
                    <strong>Мини-чат группы</strong>
                    <span>Откроется за 2 часа до встречи</span>
                </div>
            </div>
        </div>
    </section>

    <section class="groups" id="groups">
        <div class="groups__head">
            <h2 class="groups__title">Группы сегодня</h2>
        </div>

        <div class="groups__list">
            <?php if (count($groups) === 0): ?>
                <article class="group">
                    <span class="chip chip--full">Пока пусто</span>
                    <h3 class="group__name">Групп пока нет</h3>
                    <p class="group__info">Станьте первым: поставьте метку на карте.</p>
                    <div class="progress"><span class="progress__bar" style="width: 0%"></span></div>
                    <p class="group__meta">Чат откроется автоматически за 2 часа до встречи</p>
                    <a class="btn btn--primary group__btn" href="<?= url('map.php') ?>">Открыть карту</a>
                </article>
            <?php else: ?>
                <?php foreach ($groups as $group): ?>
                    <?php
                    $status = $group['status'];
                    $chip = STATUS_CHIPS[$status];
                    $percent = min(100, (int) round($group['have'] / max(1, $group['total']) * 100));
                    $groupUrl = url('map.php') . '#group-' . $group['id'];
                    ?>
                    <article class="group">
                        <span class="chip <?= e($chip['chip']) ?>"><?= e($chip['text']) ?></span>
                        <h3 class="group__name"><?= e($group['name']) ?></h3>
                        <p class="group__info"><?= e($group['time']) ?> · <?= e($group['place']) ?></p>
                        <div class="progress"><span class="progress__bar" style="width: <?= $percent ?>%"></span></div>
                        <p class="group__meta">
                            <?= $group['have'] ?> из <?= $group['total'] ?> участников · чат с <?= e($group['chat']) ?>
                        </p>
                        <?php if ($status === 'full'): ?>
                            <span class="btn group__btn group__btn--full">Группа набрана</span>
                        <?php elseif ($user !== null): ?>
                            <a class="btn btn--primary group__btn" href="<?= e($groupUrl) ?>">Присоединиться</a>
                        <?php else: ?>
                            <button class="btn btn--primary group__btn" type="button"
                                    data-open-auth data-href="<?= e($groupUrl) ?>">Присоединиться</button>
                        <?php endif; ?>
                    </article>
                <?php endforeach; ?>
            <?php endif; ?>
        </div>
    </section>

    <section class="how" id="how">
        <h2 class="how__title">Как это работает</h2>
        <ol class="steps">
            <li class="step">
                <span class="step__num">1</span>
                <h3 class="step__title">Поставь метку</h3>
                <p class="step__text">Выбери активность, время и место на карте Гродно.</p>
            </li>
            <li class="step">
                <span class="step__num">2</span>
                <h3 class="step__title">Группа соберётся сама</h3>
                <p class="step__text">Запросы рядом по времени и месту объединяются в одну группу.</p>
            </li>
            <li class="step">
                <span class="step__num">3</span>
                <h3 class="step__title">Мини-чат за 2 часа</h3>
                <p class="step__text">Участники группы договариваются в чате, он закрывается после встречи.</p>
            </li>
        </ol>
    </section>
</main>

<?php
$scripts = [];
$showFooter = true;
require __DIR__ . '/includes/footer.php';
