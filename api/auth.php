<?php
declare(strict_types=1);

define('SPORTMAP_API', true);
require __DIR__ . '/../includes/config.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    json_out([
        'ok' => true,
        'user' => current_user(),
    ]);
}

if ($method !== 'POST') {
    json_error('Метод не поддерживается.', 405);
}

$data = json_input();
$action = (string) ($data['action'] ?? '');

if ($action === 'register') {
    $username = trim((string) ($data['username'] ?? ''));
    $email = mb_strtolower(trim((string) ($data['email'] ?? '')));
    $password = (string) ($data['password'] ?? '');

    if (mb_strlen($username) < 2 || mb_strlen($username) > 30) {
        json_error('Имя должно быть от 2 до 30 символов.', 422, 'username');
    }
    if (!preg_match('/^[\p{L}\d _.\-]+$/u', $username)) {
        json_error('В имени можно использовать буквы, цифры, пробел, точку, дефис и подчёркивание.', 422, 'username');
    }
    if (mb_strlen($email) > 190) {
        json_error('Email слишком длинный.', 422, 'email');
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        json_error('Введите email в формате name@example.com.', 422, 'email');
    }
    if (mb_strlen($password) < 8) {
        json_error('Пароль должен быть не короче 8 символов.', 422, 'password');
    }
    if (strlen($password) > 72) {
        json_error('Пароль слишком длинный. Максимум 72 символа.', 422, 'password');
    }

    $pdo = db();

    $stmt = $pdo->prepare('SELECT id FROM users WHERE username = ? LIMIT 1');
    $stmt->execute([$username]);
    if ($stmt->fetch()) {
        json_error('Это имя уже занято.', 409, 'username');
    }

    $stmt = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
    $stmt->execute([$email]);
    if ($stmt->fetch()) {
        json_error('Этот email уже зарегистрирован.', 409, 'email');
    }

    try {
        $stmt = $pdo->prepare('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)');
        $stmt->execute([$username, $email, password_hash($password, PASSWORD_DEFAULT)]);
    } catch (PDOException $exception) {
        if ((string) $exception->getCode() === '23000') {
            json_error('Такое имя или email уже заняты.', 409);
        }
        throw $exception;
    }

    $userId = (int) $pdo->lastInsertId();
    login_user($userId);

    json_out([
        'ok' => true,
        'user' => [
            'id' => $userId,
            'name' => $username,
            'email' => $email,
        ],
    ], 201);
}

if ($action === 'login') {
    $login = trim((string) ($data['login'] ?? ''));
    $password = (string) ($data['password'] ?? '');

    if ($login === '') {
        json_error('Введите логин.', 422, 'login');
    }
    if ($password === '') {
        json_error('Введите пароль.', 422, 'password');
    }

    $stmt = db()->prepare('SELECT id, username, email, password_hash FROM users WHERE username = ? OR email = ? LIMIT 1');
    $stmt->execute([$login, $login]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, (string) $user['password_hash'])) {
        json_error('Неверный логин или пароль.', 401);
    }

    login_user((int) $user['id']);

    json_out([
        'ok' => true,
        'user' => [
            'id' => (int) $user['id'],
            'name' => (string) $user['username'],
            'email' => (string) $user['email'],
        ],
    ]);
}

if ($action === 'logout') {
    logout_user();
    json_out(['ok' => true]);
}

json_error('Неизвестное действие.', 400);
