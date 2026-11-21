<?php
// ================================================================
// index.php — Routeur principal de l'API PlagioDetect
// ================================================================

require_once __DIR__ . '/helpers/response.php';

// Headers CORS (toujours en premier)
setCorsHeaders();

// Répondre aux requêtes OPTIONS (preflight CORS)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Récupérer le chemin de la requête
$requestUri  = $_SERVER['REQUEST_URI'];
$scriptName  = dirname($_SERVER['SCRIPT_NAME']);
$path        = str_replace($scriptName, '', parse_url($requestUri, PHP_URL_PATH));
$path        = '/' . trim($path, '/');
$method      = $_SERVER['REQUEST_METHOD'];

// ── Découper le chemin en segments ──────────────────────────────
// ex: /admin/students/5/transfer → ['admin', 'students', '5', 'transfer']
$segments = array_values(array_filter(explode('/', $path)));

$segment0 = $segments[0] ?? '';
$segment1 = $segments[1] ?? '';
$segment2 = $segments[2] ?? '';
$segment3 = $segments[3] ?? '';

// ── Routing ─────────────────────────────────────────────────────
switch ($segment0) {

    case 'auth':
        require_once __DIR__ . '/routes/auth.php';
        handleAuth($method, $segment1);
        break;

    case 'admin':
        require_once __DIR__ . '/routes/admin.php';
        handleAdmin($method, $segment1, $segment2, $segment3);
        break;

    case 'teacher':
        require_once __DIR__ . '/routes/teacher.php';
        handleTeacher($method, $segment1, $segment2, $segment3);
        break;

    case 'student':
        require_once __DIR__ . '/routes/student.php';
        handleStudent($method, $segment1, $segment2, $segment3);
        break;

    case 'notifications':
        require_once __DIR__ . '/routes/notifications.php';
        handleNotifications($method, $segment1, $segment2);
        break;

    case 'analyses':
        require_once __DIR__ . '/routes/analyses.php';
        handleAnalyses($method, $segment1);
        break;

    default:
        respondError('Route introuvable.', 404);
}
