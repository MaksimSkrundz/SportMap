-- Демо-данные для пустой базы SportMap.
-- Пароль всех демо-пользователей: password123

-- Время в проекте — минское (UTC+3), как и в includes/config.php
SET time_zone = '+03:00';

INSERT INTO users (id, username, email, password_hash) VALUES
    (1, 'anna',   'anna@example.com',   '$2y$10$ABkNyZ1T1roVLKkmsuRYcuZveqChRwPSbBDiP6o/TCb02xSCY2Dme'),
    (2, 'maksim', 'maksim@example.com', '$2y$10$ABkNyZ1T1roVLKkmsuRYcuZveqChRwPSbBDiP6o/TCb02xSCY2Dme'),
    (3, 'oleg',   'oleg@example.com',   '$2y$10$ABkNyZ1T1roVLKkmsuRYcuZveqChRwPSbBDiP6o/TCb02xSCY2Dme'),
    (4, 'igor',   'igor@example.com',   '$2y$10$ABkNyZ1T1roVLKkmsuRYcuZveqChRwPSbBDiP6o/TCb02xSCY2Dme')
ON DUPLICATE KEY UPDATE username = VALUES(username);

INSERT INTO sport_groups (id, user_id, sport, place, description, total, lat, lng, starts_at) VALUES
    (1, 1, 'volleyball', 'Парк Жилибера', 'Играем на песке, мяч есть.', 6, 53.669200, 23.823600, NOW() + INTERVAL 3 HOUR),
    (2, 3, 'badminton', 'Спорткомплекс в центре', 'Нужен один игрок, ракетки есть.', 2, 53.678100, 23.829500, NOW() + INTERVAL 1 HOUR),
    (3, 2, 'basketball', 'Площадка у ЦСК «Неман»', 'Собираемся на открытой площадке.', 10, 53.674200, 23.841800, NOW() + INTERVAL 4 HOUR),
    (4, 4, 'tennis', 'Корты на Фолюш', 'Группа набрана, корт забронирован.', 4, 53.665000, 23.835000, NOW() + INTERVAL 5 HOUR),
    (5, 1, 'football', 'Стадион «Неман»', 'Вчерашняя игра, чат уже закрыт.', 10, 53.672000, 23.830000, NOW() - INTERVAL 1 HOUR),
    (6, 1, 'football', 'Стадион «Неман»', 'Завтрашняя игра, присоединяйтесь.', 10, 53.672000, 23.830000, NOW() + INTERVAL 26 HOUR)
ON DUPLICATE KEY UPDATE id = VALUES(id);

INSERT INTO members (group_id, user_id) VALUES
    (1, 1), (1, 2), (1, 3),
    (2, 3),
    (3, 2), (3, 1), (3, 3), (3, 4),
    (4, 4), (4, 1), (4, 2), (4, 3),
    (5, 1), (5, 2), (5, 3),
    (6, 1)
ON DUPLICATE KEY UPDATE group_id = VALUES(group_id);

INSERT INTO messages (group_id, user_id, body, created_at) VALUES
    (2, 3, 'Ракетки есть, воланы тоже. Играем на двоих?', NOW() - INTERVAL 50 MINUTE),
    (5, 1, 'Спасибо за игру, было здорово!', NOW() - INTERVAL 90 MINUTE),
    (5, 2, 'Взаимно, в следующий раз повторим.', NOW() - INTERVAL 85 MINUTE);
