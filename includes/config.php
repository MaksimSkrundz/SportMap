<?php
declare(strict_types=1);

/*
 * Настройки проекта.
 *
 * Для OpenServer обычно достаточно значений по умолчанию:
 * пользователь root и пустой пароль. Если вы меняли пароль MySQL,
 * укажите его в DB_PASS.
 */

const DB_HOST = '127.0.0.1';
const DB_NAME = 'sportmap';
const DB_USER = 'root';
const DB_PASS = '';

date_default_timezone_set('Europe/Minsk');

/*
 * BASE_URL — путь к папке проекта относительно корня сайта.
 * Например, для http://sportmap/ это пустая строка,
 * а для http://localhost/SportMap/ — "/SportMap".
 * Благодаря этому ссылки и запросы к API работают и в корне, и в подпапке.
 */
$projectRoot = str_replace('\\', '/', (string) realpath(__DIR__ . '/..'));
$documentRoot = str_replace('\\', '/', (string) realpath($_SERVER['DOCUMENT_ROOT'] ?? ''));
$basePath = '';

if ($documentRoot !== '' && strncasecmp($projectRoot, $documentRoot, strlen($documentRoot)) === 0) {
    $basePath = substr($projectRoot, strlen($documentRoot));
}

define('BASE_URL', rtrim($basePath, '/'));

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => BASE_URL === '' ? '/' : BASE_URL . '/',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

require_once __DIR__ . '/functions.php';

// API всегда отвечает JSON, даже если случилась непредвиденная ошибка.
if (defined('SPORTMAP_API') && SPORTMAP_API) {
    ini_set('display_errors', '0');
    ini_set('log_errors', '1');

    set_exception_handler(static function (Throwable $exception): void {
        error_log(
            'SportMap API: ' . $exception->getMessage() .
            ' in ' . $exception->getFile() . ':' . $exception->getLine()
        );

        if (!headers_sent()) {
            http_response_code(500);
            header('Content-Type: application/json; charset=utf-8');
        }

        echo json_encode([
            'ok' => false,
            'error' => 'Внутренняя ошибка сервера. Попробуйте ещё раз.',
        ], JSON_UNESCAPED_UNICODE);
    });
}
