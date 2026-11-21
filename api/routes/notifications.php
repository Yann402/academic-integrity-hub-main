<?php
// ================================================================
// routes/notifications.php — Notifications utilisateur
// ================================================================

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../helpers/response.php';

function handleNotifications(string $method, string $id, string $action): void {
    $auth = requireAuth();
    $db   = getDB();

    // PUT /notifications/:id/read
    if ($method === 'PUT' && $id && $action === 'read') {
        $stmt = $db->prepare("UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?");
        $stmt->execute([$id, $auth['user_id']]);
        respond(['message' => msg('notif_read')]);
    }

    // GET /notifications
    if ($method === 'GET' && !$id) {
        $stmt = $db->prepare("
            SELECT * FROM notifications
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT 50
        ");
        $stmt->execute([$auth['user_id']]);
        respond($stmt->fetchAll());
    }

    respondError(msg('not_found'), 404);
}
