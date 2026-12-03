<?php
declare(strict_types=1);

require __DIR__ . '/includes/config.php';

$user = current_user();
$groups = fetch_groups($user['id'] ?? null, 'map');

$pageTitle = 'Карта - Найди партнёра';
$active = 'map';
$pageClass = 'page--map';
$styles = ['vendor/leaflet/leaflet.css', 'css/map.css'];
$bootstrap = ['SPORT_GROUPS' => $groups];

require __DIR__ . '/includes/head.php';
require __DIR__ . '/includes/header.php';
?>
<main class="main map-page">
    <aside class="sidebar">
        <h1 class="sidebar__title">Метки в Гродно</h1>

        <input class="field__control" type="search" name="q"
            placeholder="Поиск по месту или активности" aria-label="Поиск по месту или активности">

        <div class="filters">
            <div class="filters__group" role="radiogroup" aria-labelledby="f-sport">
                <span class="filters__title" id="f-sport">Активность</span>
                <div class="filters__row">
                    <label class="filter">
                        <input class="filter__input" type="radio" name="sport" value="all" checked>
                        <span class="filter__text">Все</span>
                    </label>
                    <label class="filter">
                        <input class="filter__input" type="radio" name="sport" value="volleyball">
                        <span class="filter__text">Волейбол</span>
                    </label>
                    <label class="filter">
                        <input class="filter__input" type="radio" name="sport" value="basketball">
                        <span class="filter__text">Баскетбол</span>
                    </label>
                    <label class="filter">
                        <input class="filter__input" type="radio" name="sport" value="football">
                        <span class="filter__text">Футбол</span>
                    </label>
                    <label class="filter">
                        <input class="filter__input" type="radio" name="sport" value="tennis">
                        <span class="filter__text">Теннис</span>
                    </label>
                    <label class="filter">
                        <input class="filter__input" type="radio" name="sport" value="badminton">
                        <span class="filter__text">Бадминтон</span>
                    </label>
                </div>
            </div>

            <div class="filters__group" role="radiogroup" aria-labelledby="f-time">
                <span class="filters__title" id="f-time">Время</span>
                <div class="filters__row">
                    <label class="filter">
                        <input class="filter__input" type="radio" name="time" value="all" checked>
                        <span class="filter__text">Все</span>
                    </label>
                    <label class="filter">
                        <input class="filter__input" type="radio" name="time" value="now">
                        <span class="filter__text">Сейчас</span>
                    </label>
                    <label class="filter">
                        <input class="filter__input" type="radio" name="time" value="today">
                        <span class="filter__text">Сегодня</span>
                    </label>
                    <label class="filter">
                        <input class="filter__input" type="radio" name="time" value="tomorrow">
                        <span class="filter__text">Завтра</span>
                    </label>
                </div>
            </div>
        </div>

        <p class="sidebar__count"></p>

        <ul class="results"></ul>

        <div class="results__empty" id="resultsEmpty" hidden>
            <p class="results__empty-title">Групп не найдено</p>
            <p class="results__empty-text">Здесь пока никого нет. Кликните на карту и поставьте первую метку.</p>
        </div>
    </aside>

    <section class="map-area" aria-label="Карта">
        <div class="map-area__canvas" id="map" role="application" aria-label="Карта Гродно с метками"></div>

        <p class="map-area__hint">Кликните на карту, чтобы поставить метку</p>

        <ul class="legend" aria-label="Обозначения на карте">
            <li class="legend__item"><span class="legend__dot legend__dot--primary"></span>Набирается</li>
            <li class="legend__item"><span class="legend__dot legend__dot--accent"></span>Скоро</li>
            <li class="legend__item"><span class="legend__dot legend__dot--full"></span>Набрано</li>
        </ul>
    </section>
</main>

<dialog class="mark-dialog" id="markDialog" aria-labelledby="markDialogTitle" tabindex="-1" autofocus>
    <form class="mark-form" id="markForm" action="#" method="post" novalidate>
        <div class="mark-form__head">
            <h2 class="mark-form__title" id="markDialogTitle">Новая метка</h2>
            <button class="auth-dialog__close" type="button" aria-label="Закрыть" data-close>&times;</button>
        </div>
        <p class="mark-form__coords" id="markCoords"></p>

        <fieldset class="mark-form__group">
            <legend class="field__label">Активность</legend>
            <div class="filters__row">
                <label class="filter">
                    <input class="filter__input" type="radio" name="markSport" value="volleyball" required>
                    <span class="filter__text">Волейбол</span>
                </label>
                <label class="filter">
                    <input class="filter__input" type="radio" name="markSport" value="basketball" required>
                    <span class="filter__text">Баскетбол</span>
                </label>
                <label class="filter">
                    <input class="filter__input" type="radio" name="markSport" value="football" required>
                    <span class="filter__text">Футбол</span>
                </label>
                <label class="filter">
                    <input class="filter__input" type="radio" name="markSport" value="tennis" required>
                    <span class="filter__text">Теннис</span>
                </label>
                <label class="filter">
                    <input class="filter__input" type="radio" name="markSport" value="badminton" required>
                    <span class="filter__text">Бадминтон</span>
                </label>
            </div>
        </fieldset>

        <div class="mark-form__row">
            <div class="field">
                <label class="field__label" for="markTime">Время встречи</label>
                <input class="field__control" id="markTime" name="time" type="time" required>
            </div>
            <div class="field">
                <label class="field__label" for="markTotal">Сколько человек нужно</label>
                <input class="field__control" id="markTotal" name="total" type="number"
                    min="2" max="30" step="1" value="4" inputmode="numeric" required>
            </div>
        </div>

        <div class="field">
            <label class="field__label" for="markPlace">Место</label>
            <input class="field__control" id="markPlace" name="place" type="text" maxlength="60"
                placeholder="Например, площадка у школы №5">
        </div>

        <div class="field">
            <label class="field__label" for="markDesc">Описание</label>
            <textarea class="field__control" id="markDesc" name="desc" rows="3" maxlength="200"
                placeholder="Уровень игры, что взять с собой"></textarea>
            <span class="field__hint" id="markDescCount">0 / 200</span>
        </div>

        <p class="mark-form__error" id="markError" role="alert" hidden></p>

        <div class="mark-form__actions">
            <button class="btn btn--outline" type="button" data-close>Отмена</button>
            <button class="btn btn--primary" type="submit">Поставить метку</button>
        </div>
    </form>
</dialog>

<script src="<?= asset('vendor/leaflet/leaflet.js') ?>"></script>
<?php
$scripts = ['js/data.js', 'js/map.js'];
$showFooter = false;
require __DIR__ . '/includes/footer.php';
