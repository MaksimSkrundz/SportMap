<?php
declare(strict_types=1);

const SPORTS = [
    'volleyball' => 'Волейбол',
    'basketball' => 'Баскетбол',
    'football' => 'Футбол',
    'tennis' => 'Теннис',
    'badminton' => 'Бадминтон',
];

const STATUS_CHIPS = [
    'open' => ['text' => 'Набирается', 'chip' => 'chip--soft', 'pin' => 'sm-pin--primary'],
    'soon' => ['text' => 'Нужен 1 игрок', 'chip' => 'chip--amber', 'pin' => 'sm-pin--accent'],
    'full' => ['text' => 'Набрано', 'chip' => 'chip--full', 'pin' => 'sm-pin--full'],
];

function e(mixed $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function url(string $path = ''): string
{
    $path = ltrim($path, '/');
    return BASE_URL . ($path === '' ? '/' : '/' . $path);
}

function asset(string $path): string
{
    return url($path);
}

function db(): PDO
{
    static $pdo = null;

    if ($pdo instanceof PDO) {
        return $pdo;
    }

    try {
        $pdo = new PDO(
            'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
            DB_USER,
            DB_PASS,
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]
        );
        $pdo->exec("SET time_zone = '+03:00'");
    } catch (PDOException $exception) {
        if (defined('SPORTMAP_API') && SPORTMAP_API) {
            http_response_code(500);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode([
                'ok' => false,
                'error' => 'База данных недоступна. Запустите install.php.',
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        http_response_code(500);
        echo '<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><title>Нет базы данных</title>';
        echo '<body style="max-width:720px;margin:48px auto;padding:0 20px;font-family:Inter,Segoe UI,Arial,sans-serif">';
        echo '<h1>База данных не установлена</h1>';
        echo '<p>Откройте <a href="' . e(url('install.php')) . '">install.php</a>, чтобы создать таблицы и демо-данные.</p>';
        echo '<p style="color:#64748B">' . e($exception->getMessage()) . '</p>';
        echo '</body></html>';
        exit;
    }

    return $pdo;
}

function current_user(): ?array
{
    static $loaded = false;
    static $user = null;

    if ($loaded) {
        return $user;
    }
    $loaded = true;

    $userId = $_SESSION['user_id'] ?? null;
    if ($userId === null) {
        return null;
    }

    $stmt = db()->prepare('SELECT id, username, email FROM users WHERE id = ?');
    $stmt->execute([(int) $userId]);
    $row = $stmt->fetch();

    if (!$row) {
        unset($_SESSION['user_id']);
        return null;
    }

    $user = [
        'id' => (int) $row['id'],
        'name' => (string) $row['username'],
        'email' => (string) $row['email'],
    ];

    return $user;
}

function login_user(int $userId): void
{
    session_regenerate_id(true);
    $_SESSION['user_id'] = $userId;
}

function logout_user(): void
{
    $_SESSION = [];

    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires' => time() - 42000,
            'path' => $params['path'],
            'domain' => $params['domain'],
            'secure' => (bool) $params['secure'],
            'httponly' => (bool) $params['httponly'],
            'samesite' => $params['samesite'] ?? 'Lax',
        ]);
    }

    session_destroy();
}

function json_out(array $data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function json_error(string $message, int $status = 400, ?string $field = null): void
{
    json_out([
        'ok' => false,
        'error' => $message,
        'field' => $field,
    ], $status);
}

function json_input(): array
{
    $raw = file_get_contents('php://input');

    if ($raw === false || $raw === '') {
        return $_POST;
    }

    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function require_user_json(): array
{
    $user = current_user();
    if ($user === null) {
        json_error('Войдите в аккаунт.', 401);
    }
    return $user;
}

function sport_name(string $sport): string
{
    return SPORTS[$sport] ?? $sport;
}

function status_for(int $have, int $total): string
{
    if ($have >= $total) {
        return 'full';
    }
    if ($total - $have === 1) {
        return 'soon';
    }
    return 'open';
}

function initials(string $name): string
{
    $words = preg_split('/\s+/u', trim($name)) ?: [];
    $words = array_values(array_filter($words, static fn (string $word): bool => $word !== ''));

    if (count($words) === 0) {
        return '?';
    }
    if (count($words) === 1) {
        return mb_strtoupper(mb_substr($words[0], 0, 1));
    }

    return mb_strtoupper(mb_substr($words[0], 0, 1) . mb_substr($words[1], 0, 1));
}

function format_group(array $row, ?int $viewerId): array
{
    $startsAt = new DateTimeImmutable((string) $row['starts_at']);
    $chatAt = $startsAt->modify('-2 hours');
    $have = (int) ($row['have'] ?? 0);
    $total = (int) $row['total'];

    return [
        'id' => (int) $row['id'],
        'sport' => (string) $row['sport'],
        'name' => sport_name((string) $row['sport']),
        'time' => $startsAt->format('H:i'),
        'place' => (string) $row['place'],
        'desc' => (string) ($row['description'] ?? ''),
        'have' => $have,
        'total' => $total,
        'status' => status_for($have, $total),
        'chat' => $chatAt->format('H:i'),
        'startsAt' => $startsAt->format('c'),
        'chatAt' => $chatAt->format('c'),
        'date' => $startsAt->format('Y-m-d'),
        'lat' => (float) $row['lat'],
        'lng' => (float) $row['lng'],
        'mine' => $viewerId !== null && (int) $row['user_id'] === $viewerId,
        'joined' => $viewerId !== null && !empty($row['joined']),
        'creator' => (string) ($row['creator'] ?? ''),
    ];
}

function fetch_groups(?int $viewerId, string $scope = 'map', ?int $limit = null): array
{
    $pdo = db();
    $params = [];
    $join = '';
    $where = [];
    $order = 'g.starts_at ASC';

    if ($scope === 'profile_marks') {
        $where[] = 'g.user_id = :scope_uid';
        $params[':scope_uid'] = $viewerId;
        $order = 'g.created_at DESC';
    } elseif ($scope === 'profile_joined') {
        $join = 'JOIN members my ON my.group_id = g.id AND my.user_id = :join_uid';
        $params[':join_uid'] = $viewerId;
        $where[] = 'g.user_id <> :join_uid2';
        $params[':join_uid2'] = $viewerId;
        $order = 'g.starts_at DESC';
    } else {
        $where[] = 'g.starts_at >= NOW()';
    }

    if ($viewerId !== null) {
        $joinedSql = 'EXISTS(SELECT 1 FROM members mj WHERE mj.group_id = g.id AND mj.user_id = :viewer_uid)';
        $params[':viewer_uid'] = $viewerId;
    } else {
        $joinedSql = '0';
    }

    $sql = 'SELECT g.*, u.username AS creator,
                (SELECT COUNT(*) FROM members m WHERE m.group_id = g.id) AS have,
                ' . $joinedSql . ' AS joined
            FROM sport_groups g
            JOIN users u ON u.id = g.user_id
            ' . $join . '
            WHERE ' . implode(' AND ', $where) . '
            ORDER BY ' . $order;

    if ($limit !== null) {
        $sql .= ' LIMIT ' . max(1, $limit);
    }

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    return array_map(
        static fn (array $row): array => format_group($row, $viewerId),
        $stmt->fetchAll()
    );
}

function fetch_group_by_id(int $groupId, ?int $viewerId): ?array
{
    $pdo = db();
    $params = [':id' => $groupId];

    if ($viewerId !== null) {
        $joinedSql = 'EXISTS(SELECT 1 FROM members mj WHERE mj.group_id = g.id AND mj.user_id = :viewer_uid)';
        $params[':viewer_uid'] = $viewerId;
    } else {
        $joinedSql = '0';
    }

    $sql = 'SELECT g.*, u.username AS creator,
                (SELECT COUNT(*) FROM members m WHERE m.group_id = g.id) AS have,
                ' . $joinedSql . ' AS joined
            FROM sport_groups g
            JOIN users u ON u.id = g.user_id
            WHERE g.id = :id';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $row = $stmt->fetch();

    return $row ? format_group($row, $viewerId) : null;
}

function format_chat(array $row, int $viewerId): array
{
    $startsAt = new DateTimeImmutable((string) $row['starts_at']);
    $chatAt = $startsAt->modify('-2 hours');

    $chat = [
        'id' => (int) $row['id'],
        'sport' => (string) $row['sport'],
        'name' => sport_name((string) $row['sport']),
        'place' => (string) $row['place'],
        'desc' => (string) ($row['description'] ?? ''),
        'total' => (int) $row['total'],
        'members' => (int) ($row['members'] ?? 0),
        'startsAt' => $startsAt->format('c'),
        'chatAt' => $chatAt->format('c'),
        'date' => $startsAt->format('Y-m-d'),
        'creator' => (string) ($row['creator'] ?? ''),
    ];

    if (array_key_exists('last_body', $row) && $row['last_body'] !== null) {
        $chat['lastMessage'] = [
            'from' => (string) ($row['last_from'] ?? ''),
            'own' => (int) ($row['last_user_id'] ?? 0) === $viewerId,
            'text' => (string) $row['last_body'],
            'at' => (new DateTimeImmutable((string) $row['last_at']))->format('c'),
        ];
    }

    return $chat;
}

function format_message(array $row, int $viewerId): array
{
    return [
        'id' => (int) $row['id'],
        'from' => (string) $row['username'],
        'own' => (int) $row['user_id'] === $viewerId,
        'text' => (string) $row['body'],
        'at' => (new DateTimeImmutable((string) $row['created_at']))->format('c'),
    ];
}

function fetch_chats(int $viewerId): array
{
    $sql = 'SELECT g.*, u.username AS creator,
                (SELECT COUNT(*) FROM members m WHERE m.group_id = g.id) AS members,
                (SELECT ms.body FROM messages ms WHERE ms.group_id = g.id ORDER BY ms.created_at DESC, ms.id DESC LIMIT 1) AS last_body,
                (SELECT ms.created_at FROM messages ms WHERE ms.group_id = g.id ORDER BY ms.created_at DESC, ms.id DESC LIMIT 1) AS last_at,
                (SELECT ms.user_id FROM messages ms WHERE ms.group_id = g.id ORDER BY ms.created_at DESC, ms.id DESC LIMIT 1) AS last_user_id,
                (SELECT u2.username FROM messages ms JOIN users u2 ON u2.id = ms.user_id WHERE ms.group_id = g.id ORDER BY ms.created_at DESC, ms.id DESC LIMIT 1) AS last_from
            FROM sport_groups g
            JOIN users u ON u.id = g.user_id
            JOIN members my ON my.group_id = g.id AND my.user_id = :uid
            WHERE g.starts_at >= NOW() - INTERVAL 1 DAY
            ORDER BY g.starts_at ASC';

    $stmt = db()->prepare($sql);
    $stmt->execute([':uid' => $viewerId]);

    return array_map(
        static fn (array $row): array => format_chat($row, $viewerId),
        $stmt->fetchAll()
    );
}

function fetch_chat_detail(int $groupId, int $viewerId): ?array
{
    $sql = 'SELECT g.*, u.username AS creator,
                (SELECT COUNT(*) FROM members m WHERE m.group_id = g.id) AS members
            FROM sport_groups g
            JOIN users u ON u.id = g.user_id
            JOIN members my ON my.group_id = g.id AND my.user_id = :uid
            WHERE g.id = :id';

    $stmt = db()->prepare($sql);
    $stmt->execute([':uid' => $viewerId, ':id' => $groupId]);
    $row = $stmt->fetch();

    if (!$row) {
        return null;
    }

    $chat = format_chat($row, $viewerId);

    $stmt = db()->prepare(
        'SELECT ms.*, u.username
         FROM messages ms
         JOIN users u ON u.id = ms.user_id
         WHERE ms.group_id = :id
         ORDER BY ms.created_at ASC, ms.id ASC'
    );
    $stmt->execute([':id' => $groupId]);

    $chat['messages'] = array_map(
        static fn (array $message): array => format_message($message, $viewerId),
        $stmt->fetchAll()
    );

    if (count($chat['messages']) > 0) {
        $chat['lastMessage'] = $chat['messages'][count($chat['messages']) - 1];
    }

    return $chat;
}
