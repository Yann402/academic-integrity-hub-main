<?php
// ================================================================
// routes/auth.php — Authentification (login / logout)
// ================================================================

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/jwt.php';
require_once __DIR__ . '/../helpers/response.php';

function handleAuth(string $method, string $action): void {

    // POST /auth/login
    if ($method === 'POST' && $action === 'login') {
        $body = getJsonBody();
        requireFields($body, ['email', 'password']);

        $db = getDB();
        $stmt = $db->prepare("SELECT * FROM users WHERE email = ?");
        $stmt->execute([$body['email']]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($body['password'], $user['password'])) {
            respondError(msg('invalid_credentials'), 401);
        }

        $token = jwtEncode([
            'user_id' => $user['id'],
            'email'   => $user['email'],
            'role'    => $user['role'],
        ]);

        respond([
            'token' => $token,
            'user'  => [
                'id'         => (string) $user['id'],
                'first_name' => $user['first_name'],
                'last_name'  => $user['last_name'],
                'email'      => $user['email'],
                'role'       => $user['role'],
            ],
        ]);
    }

    // POST /auth/logout
    if ($method === 'POST' && $action === 'logout') {
        respond(['message' => msg('logged_out')]);
    }

    // GET sur une route POST-only : message utile pour le debug
    if ($method === 'GET') {
        respond(['status' => 'ok', 'message' => 'PlagioDetect API - use POST for auth/login']);
    }

    respondError(msg('not_found'), 404);
}
