<?php
declare(strict_types=1);

define('SPORTMAP_API', true);
require __DIR__ . '/../includes/config.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$user = require_user_json();

if ($method === 'GET') {
    $chatId = isset($_GET['id']) ? (int) $_GET['id'] : 0;

    if ($chatId > 0) {
        $chat = fetch_chat_detail($chatId, $user['id']);
        if ($chat === null) {
            json_error('Чат не найден.', 404);
        }
        json_out([
            'ok' => true,
            'chat' => $chat,
        ]);
    }

    json_out([
        'ok' => true,
        'chats' => fetch_chats($user['id']),
    ]);
}

if ($method !== 'POST') {
    json_error('Метод не поддерживается.', 405);
}

$data = json_input();
$chatId = (int) ($data['id'] ?? 0);
$text = trim((string) ($data['message'] ?? ''));

if ($chatId <= 0) {
    json_error('Чат не найден.', 404);
}
if ($text === '') {
    json_error('Введите сообщение.', 422, 'message');
}
if (mb_strlen($text) > 300) {
    json_error('Сообщение должно быть не длиннее 300 символов.', 422, 'message');
}

$chat = fetch_chat_detail($chatId, $user['id']);
if ($chat === null) {
    json_error('Чат не найден.', 404);
}

$startsAt = new DateTimeImmutable((string) $chat['startsAt']);
$chatAt = new DateTimeImmutable((string) $chat['chatAt']);
$now = new DateTimeImmutable('now');

if ($now < $chatAt) {
    json_error('Чат ещё не открылся.', 409);
}
if ($now >= $startsAt) {
    json_error('Чат закрыт: встреча уже началась.', 409);
}

$pdo = db();
$stmt = $pdo->prepare('INSERT INTO messages (group_id, user_id, body) VALUES (?, ?, ?)');
$stmt->execute([$chatId, $user['id'], $text]);

$messageId = (int) $pdo->lastInsertId();
$stmt = $pdo->prepare(
    'SELECT ms.*, u.username
     FROM messages ms
     JOIN users u ON u.id = ms.user_id
     WHERE ms.id = ?'
);
$stmt->execute([$messageId]);
$row = $stmt->fetch();

json_out([
    'ok' => true,
    'message' => format_message($row, $user['id']),
], 201);
