<?php
// ================================================================
// helpers/response.php — Helpers de réponse JSON + CORS + i18n
// ================================================================

// ── Détection de la langue ────────────────────────────────────────
// Le frontend envoie un header X-Language: en|fr
// Sinon on lit Accept-Language du navigateur
function getLang(): string {
    $xl = $_SERVER['HTTP_X_LANGUAGE'] ?? '';
    if (in_array($xl, ['en', 'fr'])) return $xl;
    $al = $_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? 'fr';
    return str_starts_with(strtolower($al), 'en') ? 'en' : 'fr';
}

// ── Messages bilingues ────────────────────────────────────────────
const MESSAGES = [
    'invalid_credentials'    => ['fr' => 'Email ou mot de passe incorrect.',     'en' => 'Invalid email or password.'],
    'logged_out'             => ['fr' => 'Déconnexion réussie.',                 'en' => 'Logged out successfully.'],
    'token_missing'          => ['fr' => 'Token manquant ou invalide.',           'en' => 'Missing or invalid token.'],
    'token_expired'          => ['fr' => 'Token expiré ou invalide.',            'en' => 'Token expired or invalid.'],
    'access_denied'          => ['fr' => 'Accès refusé — rôle insuffisant.',     'en' => 'Access denied — insufficient role.'],
    'not_found'              => ['fr' => 'Ressource introuvable.',               'en' => 'Resource not found.'],
    'email_taken'            => ['fr' => 'Cet email est déjà utilisé.',          'en' => 'This email is already in use.'],
    'created_student'        => ['fr' => 'Étudiant créé avec succès.',           'en' => 'Student created successfully.'],
    'updated_student'        => ['fr' => 'Étudiant mis à jour.',                 'en' => 'Student updated.'],
    'deleted_student'        => ['fr' => 'Étudiant supprimé.',                   'en' => 'Student deleted.'],
    'transferred_student'    => ['fr' => 'Étudiant transféré avec succès.',      'en' => 'Student transferred successfully.'],
    'created_teacher'        => ['fr' => 'Enseignant créé avec succès.',         'en' => 'Teacher created successfully.'],
    'updated_teacher'        => ['fr' => 'Enseignant mis à jour.',               'en' => 'Teacher updated.'],
    'deleted_teacher'        => ['fr' => 'Enseignant supprimé.',                 'en' => 'Teacher deleted.'],
    'updated_promotion'      => ['fr' => 'Promotion mise à jour.',               'en' => 'Promotion updated.'],
    'deleted_promotion'      => ['fr' => 'Promotion supprimée.',                 'en' => 'Promotion deleted.'],
    'updated_module'         => ['fr' => 'Module mis à jour.',                   'en' => 'Module updated.'],
    'deleted_module'         => ['fr' => 'Module supprimé.',                     'en' => 'Module deleted.'],
    'teacher_assigned'       => ['fr' => 'Enseignant assigné au module.',        'en' => 'Teacher assigned to module.'],
    'config_updated'         => ['fr' => 'Configuration mise à jour.',           'en' => 'Configuration updated.'],
    'project_updated'        => ['fr' => 'Projet mis à jour.',                   'en' => 'Project updated.'],
    'project_deleted'        => ['fr' => 'Projet supprimé.',                     'en' => 'Project deleted.'],
    'report_opened'          => ['fr' => 'Rapport ouvert.',                      'en' => 'Report opened.'],
    'report_validated'       => ['fr' => 'Rapport validé.',                      'en' => 'Report validated.'],
    'report_rejected'        => ['fr' => 'Rapport rejeté.',                      'en' => 'Report rejected.'],
    'analysis_exists'        => ['fr' => 'Une analyse existe déjà pour ce rapport.', 'en' => 'An analysis already exists for this report.'],
    'notif_read'             => ['fr' => 'Notification marquée comme lue.',      'en' => 'Notification marked as read.'],
    'analysis_not_found'     => ['fr' => 'Aucune analyse trouvée pour ce rapport.', 'en' => 'No analysis found for this report.'],
    'file_none'              => ['fr' => 'Aucun fichier reçu.',                  'en' => 'No file received.'],
    'file_type_invalid'      => ['fr' => 'Format non supporté. Acceptés : TXT, DOC, DOCX, PDF.', 'en' => 'Unsupported format. Accepted: TXT, DOC, DOCX, PDF.'],
    'report_too_short'       => ['fr' => 'Rapport trop court',                   'en' => 'Report too short'],
    'report_already_exists'  => ['fr' => 'Vous avez déjà soumis un rapport pour ce projet.', 'en' => 'You already submitted a report for this project.'],
    'file_save_error'        => ['fr' => "Erreur lors de l'enregistrement du fichier.", 'en' => 'Error saving the file.'],
    'db_error'               => ['fr' => 'Erreur base de données.',              'en' => 'Database error.'],
    'field_required'         => ['fr' => "Le champ '%s' est requis.",            'en' => "Field '%s' is required."],
];

function msg(string $key, ...$args): string {
    $lang = getLang();
    $tpl  = MESSAGES[$key][$lang] ?? MESSAGES[$key]['fr'] ?? $key;
    return $args ? sprintf($tpl, ...$args) : $tpl;
}

// ── CORS ──────────────────────────────────────────────────────────
// UNE SEULE ligne Access-Control-Allow-Origin
// (deux lignes = navigateur rejette la réponse entière)
function setCorsHeaders(): void {
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '*';
    // Autoriser n'importe quel localhost (port variable selon Vite : 5173, 8080, 3000…)
    if (preg_match('/^https?:\/\/localhost(:\d+)?$/', $origin)) {
        header("Access-Control-Allow-Origin: $origin");
        header('Vary: Origin');
    } else {
        header('Access-Control-Allow-Origin: *');
    }
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Language');
    header('Access-Control-Max-Age: 86400');
    header('Content-Type: application/json; charset=UTF-8');
}

// ── Helpers de réponse ────────────────────────────────────────────
function respond(mixed $data, int $code = 200): never {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function respondError(string $message, int $code = 400): never {
    respond(['message' => $message], $code);
}

function getJsonBody(): array {
    $raw  = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function requireFields(array $data, array $fields): void {
    foreach ($fields as $field) {
        if (!isset($data[$field]) || $data[$field] === '') {
            respondError(msg('field_required', $field), 422);
        }
    }
}
