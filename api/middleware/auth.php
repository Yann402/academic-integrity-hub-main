<?php
// ================================================================
// middleware/auth.php — Vérification du token JWT
// ================================================================

require_once __DIR__ . '/../helpers/jwt.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../config/database.php';

function requireAuth(?string $requiredRole = null): array {
    $headers = getallheaders();
    $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? '';

    if (!str_starts_with($authHeader, 'Bearer ')) {
        respondError(msg('token_missing'), 401);
    }

    $token = substr($authHeader, 7);
    $payload = jwtDecode($token);

    if (!$payload || empty($payload['user_id'])) {
        respondError(msg('token_expired'), 401);
    }

    if ($requiredRole && $payload['role'] !== $requiredRole) {
        respondError(msg('access_denied'), 403);
    }

    return $payload;
}

function requireAnyRole(array $roles): array {
    $payload = requireAuth();
    if (!in_array($payload['role'], $roles)) {
        respondError(msg('access_denied'), 403);
    }
    return $payload;
}
