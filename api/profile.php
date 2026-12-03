<?php
declare(strict_types=1);

define('SPORTMAP_API', true);
require __DIR__ . '/../includes/config.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    json_error('Метод не поддерживается.', 405);
}

$user = require_user_json();

$marks = fetch_groups($user['id'], 'profile_marks');
$groups = fetch_groups($user['id'], 'profile_joined');

json_out([
    'ok' => true,
    'user' => $user,
    'marks' => $marks,
    'groups' => $groups,
    'stats' => [
        'marks' => count($marks),
        'groups' => count($groups),
    ],
]);
