<?php
declare(strict_types=1);

define('SPORTMAP_API', true);
require __DIR__ . '/../includes/config.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    json_error('Метод не поддерживается.', 405);
}

$user = require_user_json();
$data = json_input();

$groupId = (int) ($data['id'] ?? 0);
$action = (string) ($data['action'] ?? 'join');

if ($groupId <= 0) {
    json_error('Группа не найдена.', 404);
}
if (!in_array($action, ['join', 'leave'], true)) {
    json_error('Неизвестное действие.', 400);
}

$pdo = db();
$pdo->beginTransaction();

try {
    $stmt = $pdo->prepare('SELECT id, user_id, total FROM sport_groups WHERE id = ? FOR UPDATE');
    $stmt->execute([$groupId]);
    $group = $stmt->fetch();

    if (!$group) {
        throw new DomainException('Группа не найдена.');
    }

    $stmt = $pdo->prepare('SELECT COUNT(*) FROM members WHERE group_id = ?');
    $stmt->execute([$groupId]);
    $have = (int) $stmt->fetchColumn();

    $stmt = $pdo->prepare('SELECT 1 FROM members WHERE group_id = ? AND user_id = ? LIMIT 1');
    $stmt->execute([$groupId, $user['id']]);
    $isMember = (bool) $stmt->fetchColumn();

    if ($action === 'join') {
        if ((int) $group['user_id'] === $user['id']) {
            throw new DomainException('Это ваша метка, вы уже в группе.');
        }
        if ($isMember) {
            throw new DomainException('Вы уже в этой группе.');
        }
        if ($have >= (int) $group['total']) {
            throw new DomainException('Группа уже набрана.');
        }

        $stmt = $pdo->prepare('INSERT INTO members (group_id, user_id) VALUES (?, ?)');
        $stmt->execute([$groupId, $user['id']]);
    } else {
        if ((int) $group['user_id'] === $user['id']) {
            throw new DomainException('Нельзя выйти из своей группы. Удалите метку в профиле.');
        }
        if (!$isMember) {
            throw new DomainException('Вы не состоите в этой группе.');
        }

        $stmt = $pdo->prepare('DELETE FROM members WHERE group_id = ? AND user_id = ?');
        $stmt->execute([$groupId, $user['id']]);
    }

    $pdo->commit();
} catch (DomainException $exception) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    json_error($exception->getMessage(), 409);
} catch (Throwable $exception) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    throw $exception;
}

json_out([
    'ok' => true,
    'group' => fetch_group_by_id($groupId, $user['id']),
]);
