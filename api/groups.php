<?php
declare(strict_types=1);

define('SPORTMAP_API', true);
require __DIR__ . '/../includes/config.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$user = current_user();

if ($method === 'GET') {
    $scope = (string) ($_GET['scope'] ?? 'map');
    $allowedScopes = ['map', 'home'];

    if (!in_array($scope, $allowedScopes, true)) {
        $scope = 'map';
    }

    $limit = isset($_GET['limit']) ? (int) $_GET['limit'] : null;

    json_out([
        'ok' => true,
        'groups' => fetch_groups($user['id'] ?? null, $scope, $limit),
    ]);
}

if ($method !== 'POST') {
    json_error('Метод не поддерживается.', 405);
}

$user = require_user_json();
$data = json_input();
$action = (string) ($data['action'] ?? 'create');

if ($action === 'delete') {
    $groupId = (int) ($data['id'] ?? 0);

    $stmt = db()->prepare('SELECT user_id FROM sport_groups WHERE id = ? LIMIT 1');
    $stmt->execute([$groupId]);
    $ownerId = $stmt->fetchColumn();

    if ($ownerId === false) {
        json_error('Метка не найдена.', 404);
    }
    if ((int) $ownerId !== $user['id']) {
        json_error('Можно удалять только свои метки.', 403);
    }

    db()->prepare('DELETE FROM sport_groups WHERE id = ?')->execute([$groupId]);

    json_out(['ok' => true]);
}

if ($action !== 'create') {
    json_error('Неизвестное действие.', 400);
}

$sport = (string) ($data['sport'] ?? '');
$time = (string) ($data['time'] ?? '');
$total = filter_var($data['total'] ?? null, FILTER_VALIDATE_INT, [
    'options' => ['min_range' => 2, 'max_range' => 30],
]);
$place = trim((string) ($data['place'] ?? ''));
$description = trim((string) ($data['desc'] ?? ''));
$lat = filter_var($data['lat'] ?? null, FILTER_VALIDATE_FLOAT);
$lng = filter_var($data['lng'] ?? null, FILTER_VALIDATE_FLOAT);

if (!isset(SPORTS[$sport])) {
    json_error('Выберите активность.', 422, 'sport');
}
if (!preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $time)) {
    json_error('Укажите время встречи.', 422, 'time');
}
if ($total === false) {
    json_error('Количество человек: от 2 до 30.', 422, 'total');
}
if (mb_strlen($place) > 120) {
    json_error('Место должно быть не длиннее 120 символов.', 422, 'place');
}
if ($place === '') {
    $place = 'Место на карте';
}
if (mb_strlen($description) > 200) {
    json_error('Описание должно быть не длиннее 200 символов.', 422, 'desc');
}
if ($lat === false || $lng === false || $lat < -90 || $lat > 90 || $lng < -180 || $lng > 180) {
    json_error('Не удалось определить координаты точки.', 422);
}

[$hours, $minutes] = array_map('intval', explode(':', $time));

$timezone = new DateTimeZone('Europe/Minsk');
$now = new DateTimeImmutable('now', $timezone);
$startsAt = $now->setTime($hours, $minutes);

// Если время уже прошло, ставим метку на завтра — так группа не создаётся «в прошлом».
if ($startsAt <= $now) {
    $startsAt = $startsAt->modify('+1 day');
}

$pdo = db();
$pdo->beginTransaction();

try {
    $stmt = $pdo->prepare(
        'INSERT INTO sport_groups (user_id, sport, place, description, total, lat, lng, starts_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $user['id'],
        $sport,
        $place,
        $description,
        (int) $total,
        (float) $lat,
        (float) $lng,
        $startsAt->format('Y-m-d H:i:s'),
    ]);

    $groupId = (int) $pdo->lastInsertId();

    $stmt = $pdo->prepare('INSERT INTO members (group_id, user_id) VALUES (?, ?)');
    $stmt->execute([$groupId, $user['id']]);

    $pdo->commit();
} catch (Throwable $exception) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    throw $exception;
}

json_out([
    'ok' => true,
    'group' => fetch_group_by_id($groupId, $user['id']),
], 201);
