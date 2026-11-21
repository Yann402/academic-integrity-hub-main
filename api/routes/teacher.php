<?php
// ================================================================
// routes/teacher.php — Routes enseignant avec appel modèle IA réel
// ================================================================

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../helpers/response.php';

function handleTeacher(string $method, string $resource, string $id, string $action): void {
    $auth = requireAnyRole(['TEACHER', 'ADMIN']);
    $db   = getDB();

    $teacherStmt = $db->prepare("SELECT id FROM teachers WHERE user_id = ?");
    $teacherStmt->execute([$auth['user_id']]);
    $teacher   = $teacherStmt->fetch();
    $teacherId = $teacher['id'] ?? null;

    switch ($resource) {

        // ── /teacher/modules ─────────────────────────────────────
        case 'modules':
            if ($method === 'GET') {
                $stmt = $db->prepare("
                    SELECT m.*, p.level, p.field, p.academic_year,
                           u.first_name AS teacher_first_name, u.last_name AS teacher_last_name
                    FROM modules m
                    LEFT JOIN promotions p ON p.id = m.promotion_id
                    LEFT JOIN teachers t ON t.id = m.teacher_id
                    LEFT JOIN users u ON u.id = t.user_id
                    WHERE m.teacher_id = ?
                    ORDER BY m.name
                ");
                $stmt->execute([$teacherId]);
                respond($stmt->fetchAll());
            }
            break;

        // ── /teacher/projects ────────────────────────────────────
        case 'projects':
            if ($method === 'GET') {
                $stmt = $db->prepare("
                    SELECT p.*, m.name AS module_name, m.promotion_id,
                           pr.level, pr.field
                    FROM projects p
                    JOIN modules m ON m.id = p.module_id
                    JOIN promotions pr ON pr.id = p.promotion_id
                    WHERE m.teacher_id = ?
                    ORDER BY p.deadline ASC
                ");
                $stmt->execute([$teacherId]);
                respond($stmt->fetchAll());
            }

            if ($method === 'POST') {
                $body = getJsonBody();
                requireFields($body, ['title', 'module_id', 'promotion_id']);

                // Si promotion_id pas fourni, le déduire du module
                if (empty($body['promotion_id'])) {
                    $modStmt = $db->prepare("SELECT promotion_id FROM modules WHERE id = ?");
                    $modStmt->execute([$body['module_id']]);
                    $mod = $modStmt->fetch();
                    $body['promotion_id'] = $mod['promotion_id'] ?? null;
                }

                $stmt = $db->prepare("INSERT INTO projects (title, description, module_id, promotion_id, deadline) VALUES (?,?,?,?,?)");
                $stmt->execute([
                    $body['title'], $body['description'] ?? null,
                    $body['module_id'], $body['promotion_id'],
                    $body['deadline'] ?? null
                ]);
                $projectId = $db->lastInsertId();

                // Notifier les étudiants de la promotion
                $students = $db->prepare("SELECT s.user_id FROM students s WHERE s.promotion_id = ?");
                $students->execute([$body['promotion_id']]);
                $notifStmt = $db->prepare("INSERT INTO notifications (user_id, message, type) VALUES (?,?,?)");
                $lang = getLang();
                foreach ($students->fetchAll() as $s) {
                    $msg = $lang === 'en'
                        ? "New project available: " . $body['title']
                        : "Nouveau projet disponible : " . $body['title'];
                    $notifStmt->execute([$s['user_id'], $msg, 'NEW_PROJECT']);
                }

                respond(['id' => (string)$projectId, 'title' => $body['title'], 'module_id' => $body['module_id'], 'promotion_id' => $body['promotion_id'], 'deadline' => $body['deadline'] ?? null], 201);
            }

            if ($method === 'PUT' && $id) {
                $body = getJsonBody();
                $stmt = $db->prepare("
                    UPDATE projects SET
                        title       = COALESCE(?, title),
                        description = COALESCE(?, description),
                        deadline    = COALESCE(?, deadline)
                    WHERE id = ?
                ");
                $stmt->execute([$body['title'] ?? null, $body['description'] ?? null, $body['deadline'] ?? null, $id]);
                respond(['message' => msg('project_updated')]);
            }

            if ($method === 'DELETE' && $id) {
                $reportCount = $db->prepare("SELECT COUNT(*) FROM reports WHERE project_id = ?");
                $reportCount->execute([$id]);
                if ((int)$reportCount->fetchColumn() > 0) {
                    respondError(getLang() === 'en'
                        ? 'Cannot delete a project that already has submitted reports.'
                        : 'Impossible de supprimer un projet ayant des rapports soumis.', 409);
                }
                $db->prepare("DELETE FROM projects WHERE id = ?")->execute([$id]);
                respond(['message' => msg('project_deleted')]);
            }
            break;

        // ── /teacher/submissions ─────────────────────────────────
        case 'submissions':

            // PUT /teacher/submissions/:id/open
            if ($method === 'PUT' && $id && $action === 'open') {
                $db->prepare("UPDATE reports SET status = 'IN_REVIEW' WHERE id = ?")->execute([$id]);
                respond(['message' => msg('report_opened'), 'status' => 'IN_REVIEW']);
            }

            // PUT /teacher/submissions/:id/validate
            if ($method === 'PUT' && $id && $action === 'validate') {
                $db->prepare("UPDATE reports SET status = 'VALIDATED' WHERE id = ?")->execute([$id]);

                $info = $db->prepare("
                    SELECT r.student_id, s.user_id, p.title AS project_title,
                           u.first_name, u.last_name, u.email AS student_email,
                           pa.lexical_score, pa.semantic_score, pa.structural_score, pa.global_score
                    FROM reports r
                    JOIN students s ON s.id = r.student_id
                    JOIN users u    ON u.id = s.user_id
                    JOIN projects p ON p.id = r.project_id
                    LEFT JOIN plagiarism_analyses pa ON pa.report_id = r.id
                    WHERE r.id = ?
                ");
                $info->execute([$id]);
                $row = $info->fetch();
                if ($row) {
                    $lang = getLang();
                    $msg = $lang === 'en'
                        ? "Your report for project \"{$row['project_title']}\" has been validated."
                        : "Votre rapport pour le projet \"{$row['project_title']}\" a été validé.";
                    $db->prepare("INSERT INTO notifications (user_id, message, type) VALUES (?,?,?)")
                       ->execute([$row['user_id'], $msg, 'REPORT_VALIDATED']);
                    sendValidationEmail($row, 'VALIDATED', $lang);
                }
                respond(['message' => msg('report_validated'), 'status' => 'VALIDATED']);
            }

            // PUT /teacher/submissions/:id/reject
            if ($method === 'PUT' && $id && $action === 'reject') {
                $db->prepare("UPDATE reports SET status = 'REJECTED' WHERE id = ?")->execute([$id]);

                $info = $db->prepare("
                    SELECT s.user_id, p.title AS project_title,
                           u.first_name, u.last_name, u.email AS student_email,
                           pa.lexical_score, pa.semantic_score, pa.structural_score, pa.global_score
                    FROM reports r
                    JOIN students s ON s.id = r.student_id
                    JOIN users u    ON u.id = s.user_id
                    JOIN projects p ON p.id = r.project_id
                    LEFT JOIN plagiarism_analyses pa ON pa.report_id = r.id
                    WHERE r.id = ?
                ");
                $info->execute([$id]);
                $row = $info->fetch();
                if ($row) {
                    $lang = getLang();
                    $msg = $lang === 'en'
                        ? "Your report for project \"{$row['project_title']}\" has been rejected."
                        : "Votre rapport pour le projet \"{$row['project_title']}\" a été rejeté.";
                    $db->prepare("INSERT INTO notifications (user_id, message, type) VALUES (?,?,?)")
                       ->execute([$row['user_id'], $msg, 'REPORT_REJECTED']);
                    // Vérifier si c'est la dernière tentative
                    $cntStmt = $db->prepare(
                        "SELECT COUNT(*) FROM reports r2
                         JOIN reports r ON r.id = ?
                         WHERE r2.student_id = r.student_id AND r2.project_id = r.project_id"
                    );
                    $cntStmt->execute([$id]);
                    $isLastAttempt = ((int)$cntStmt->fetchColumn()) >= 3;
                    sendValidationEmail($row, 'REJECTED', $lang, $isLastAttempt);
                }
                respond(['message' => msg('report_rejected'), 'status' => 'REJECTED']);
            }

            // POST /teacher/submissions/:id/analyze  ← REAL MODEL CALL
            if ($method === 'POST' && $id && $action === 'analyze') {

                // Vérifier si une analyse existe déjà
                $existing = $db->prepare("SELECT id FROM plagiarism_analyses WHERE report_id = ?");
                $existing->execute([$id]);
                if ($existing->fetch()) {
                    respondError(msg('analysis_exists'), 409);
                }

                // Récupérer le rapport + config
                $reportStmt = $db->prepare("SELECT r.file_path, r.file_type FROM reports r WHERE r.id = ?");
                $reportStmt->execute([$id]);
                $report = $reportStmt->fetch();
                if (!$report) {
                    respondError(getLang() === 'en' ? 'Report not found.' : 'Rapport introuvable.', 404);
                }

                $config = $db->query("SELECT * FROM system_configuration WHERE id = 1")->fetch();
                $modelUrl = rtrim($config['model_api_url'] ?? '', '/');

                if (empty($modelUrl)) {
                    respondError(getLang() === 'en'
                        ? 'No model URL configured. Please set the model URL in the admin configuration.'
                        : 'Aucune URL de modèle configurée. Définissez l\'URL dans la configuration administrateur.',
                        422);
                }

                // Lire le texte du fichier rapport
                $filePath = __DIR__ . '/../../uploads/reports/' . basename($report['file_path']);
                // Fallback : chemin absolu XAMPP
                if (!file_exists($filePath)) {
                    $filePath = 'C:/xampp/htdocs/plagiodetect/api/uploads/reports/' . basename($report['file_path']);
                }

                $reportText = extractTextFromFile($filePath, $report['file_type']);

                if (empty(trim($reportText))) {
                    respondError(getLang() === 'en'
                        ? 'Could not extract text from the report file.'
                        : 'Impossible d\'extraire le texte du rapport.',
                        422);
                }

                // ── Appel HTTP vers le modèle (localtunnel) ──────
                $payload = json_encode(['text' => $reportText]);
                $ch = curl_init($modelUrl . '/predict');
                curl_setopt_array($ch, [
                    CURLOPT_RETURNTRANSFER => true,
                    CURLOPT_POST           => true,
                    CURLOPT_POSTFIELDS     => $payload,
                    CURLOPT_HTTPHEADER     => [
                        'Content-Type: application/json',
                        'Content-Length: ' . strlen($payload),
                        // localtunnel requires this header to bypass the tunnel warning page
                        'bypass-tunnel-reminder: true',
                    ],
                    CURLOPT_TIMEOUT        => 120, // 2 min max (le modèle peut être lent)
                    CURLOPT_SSL_VERIFYPEER => false,
                    CURLOPT_SSL_VERIFYHOST => false,
                ]);
                $response = curl_exec($ch);
                $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
                $curlError = curl_error($ch);
                curl_close($ch);

                if ($curlError || !$response) {
                    respondError(getLang() === 'en'
                        ? "Cannot reach the model: $curlError"
                        : "Impossible de contacter le modèle : $curlError",
                        503);
                }

                $result = json_decode($response, true);

                if (!$result || isset($result['error'])) {
                    $errMsg = $result['error'] ?? 'Unexpected model response';
                    respondError(getLang() === 'en'
                        ? "Model error: $errMsg"
                        : "Erreur du modèle : $errMsg",
                        502);
                }

                // ── Mapper les scores du modèle ──────────────────
                // Modèle retourne : lexical_score, semantic_score, structure_score, global_plagiat_score
                $scores = $result['scores'] ?? $result;

                // Convertir 0-1 → 0-100 pour l'affichage
                $lexical    = round(($scores['lexical_score']      ?? 0) * 100, 2);
                $semantic   = round(($scores['semantic_score']     ?? 0) * 100, 2);
                $structural = round(($scores['structure_score']    ?? 0) * 100, 2);
                $global     = round(($scores['global_plagiat_score'] ?? 0) * 100, 2);

                // ── Générer les segments suspects selon les seuils ─
                $lexThreshold  = (float)($config['lexical_threshold']    ?? 30);
                $semThreshold  = (float)($config['semantic_threshold']   ?? 25);
                $strThreshold  = (float)($config['structural_threshold'] ?? 35);
                $lang = getLang();

                $segments = [];
                if ($lexical >= $lexThreshold) {
                    $segments[] = $lang === 'en'
                        ? "High lexical similarity detected ({$lexical}% ≥ threshold {$lexThreshold}%)."
                        : "Similarité lexicale élevée détectée ({$lexical}% ≥ seuil {$lexThreshold}%).";
                }
                if ($semantic >= $semThreshold) {
                    $segments[] = $lang === 'en'
                        ? "Significant semantic similarity detected ({$semantic}% ≥ threshold {$semThreshold}%)."
                        : "Similarité sémantique significative détectée ({$semantic}% ≥ seuil {$semThreshold}%).";
                }
                if ($structural >= $strThreshold) {
                    $segments[] = $lang === 'en'
                        ? "Structural similarity detected ({$structural}% ≥ threshold {$strThreshold}%)."
                        : "Similarité structurelle détectée ({$structural}% ≥ seuil {$strThreshold}%).";
                }
                if ($global >= 50) {
                    $bestMatch = $result['best_match'] ?? null;
                    if ($bestMatch) {
                        $segments[] = ($lang === 'en' ? 'Best match source: ' : 'Source la plus similaire : ') . basename($bestMatch);
                    }
                }

                // ── Sauvegarder en base ──────────────────────────
                $stmt = $db->prepare("
                    INSERT INTO plagiarism_analyses
                        (report_id, lexical_score, semantic_score, structural_score, global_score, model_used, suspicious_segments)
                    VALUES (?, ?, ?, ?, ?, 'MACHINE_LEARNING', ?)
                ");
                $stmt->execute([$id, $lexical, $semantic, $structural, $global, json_encode($segments)]);
                $analysisId = $db->lastInsertId();

                respond([
                    'id'                 => (string)$analysisId,
                    'report_id'          => $id,
                    'lexical_score'      => $lexical,
                    'semantic_score'     => $semantic,
                    'structural_score'   => $structural,
                    'global_score'       => $global,
                    'model_used'         => 'MACHINE_LEARNING',
                    'suspicious_segments' => $segments,
                    'analysis_date'      => date('Y-m-d H:i:s'),
                ], 201);
            }

            // GET /teacher/submissions
            if ($method === 'GET' && !$id) {
                $stmt = $db->prepare("
                    SELECT r.id, r.student_id, r.project_id, r.file_path, r.file_type,
                           r.word_count, r.submission_date, r.status,
                           s.student_number,
                           u.first_name, u.last_name,
                           p.title AS project_title,
                           pa.global_score, pa.lexical_score, pa.semantic_score, pa.structural_score
                    FROM reports r
                    JOIN students s ON s.id = r.student_id
                    JOIN users u ON u.id = s.user_id
                    JOIN projects p ON p.id = r.project_id
                    JOIN modules m ON m.id = p.module_id
                    LEFT JOIN plagiarism_analyses pa ON pa.report_id = r.id
                    WHERE m.teacher_id = ?
                    ORDER BY r.submission_date DESC
                ");
                $stmt->execute([$teacherId]);
                respond($stmt->fetchAll());
            }
            break;

        // ── /teacher/stats/:promotion_id ─────────────────────────
        case 'stats':
            if ($method === 'GET' && $id) {
                $promotionId = $id;

                $total = $db->prepare("SELECT COUNT(*) FROM reports r JOIN projects p ON p.id = r.project_id WHERE p.promotion_id = ?");
                $total->execute([$promotionId]);

                $validated = $db->prepare("SELECT COUNT(*) FROM reports r JOIN projects p ON p.id = r.project_id WHERE p.promotion_id = ? AND r.status = 'VALIDATED'");
                $validated->execute([$promotionId]);

                $rejected = $db->prepare("SELECT COUNT(*) FROM reports r JOIN projects p ON p.id = r.project_id WHERE p.promotion_id = ? AND r.status = 'REJECTED'");
                $rejected->execute([$promotionId]);

                $pending = $db->prepare("SELECT COUNT(*) FROM reports r JOIN projects p ON p.id = r.project_id WHERE p.promotion_id = ? AND r.status = 'PENDING'");
                $pending->execute([$promotionId]);

                $avgScore = $db->prepare("
                    SELECT AVG(pa.global_score)
                    FROM plagiarism_analyses pa
                    JOIN reports r ON r.id = pa.report_id
                    JOIN projects p ON p.id = r.project_id
                    WHERE p.promotion_id = ?
                ");
                $avgScore->execute([$promotionId]);

                $avgScores = $db->prepare("
                    SELECT
                        AVG(pa.lexical_score)    AS avg_lexical,
                        AVG(pa.semantic_score)   AS avg_semantic,
                        AVG(pa.structural_score) AS avg_structural
                    FROM plagiarism_analyses pa
                    JOIN reports r ON r.id = pa.report_id
                    JOIN projects p ON p.id = r.project_id
                    WHERE p.promotion_id = ?
                ");
                $avgScores->execute([$promotionId]);
                $typeAvgs = $avgScores->fetch();

                $v  = (int)$validated->fetchColumn();
                $r  = (int)$rejected->fetchColumn();
                $pe = (int)$pending->fetchColumn();

                respond([
                    'averageScore'     => round((float)$avgScore->fetchColumn(), 2),
                    'totalSubmissions' => (int)$total->fetchColumn(),
                    'validated'        => $v,
                    'rejected'         => $r,
                    'pending'          => $pe,
                    'pieData' => [
                        ['name' => 'Validés',    'value' => $v,  'fill' => 'hsl(142,60%,40%)'],
                        ['name' => 'Rejetés',    'value' => $r,  'fill' => 'hsl(0,72%,51%)'],
                        ['name' => 'En attente', 'value' => $pe, 'fill' => 'hsl(38,92%,50%)'],
                    ],
                    'typeData' => [
                        ['name' => 'Lexical',     'avg' => round((float)($typeAvgs['avg_lexical']    ?? 0), 1)],
                        ['name' => 'Sémantique',  'avg' => round((float)($typeAvgs['avg_semantic']   ?? 0), 1)],
                        ['name' => 'Structurel',  'avg' => round((float)($typeAvgs['avg_structural'] ?? 0), 1)],
                    ],
                ]);
            }
            break;

        default:
            respondError(msg('not_found'), 404);
    }
}

// ── Extraction texte fichier ─────────────────────────────────────
function extractTextFromFile(string $path, string $type): string {
    if (!file_exists($path)) return '';
    $text = '';
    switch (strtoupper($type)) {
        case 'TXT':
            $text = file_get_contents($path);
            break;
        case 'PDF':
            $content = file_get_contents($path);
            preg_match_all('/stream(.*?)endstream/s', $content, $m);
            foreach ($m[1] as $stream) {
                $dec = @gzuncompress($stream);
                $text .= $dec ?: $stream;
            }
            $text = preg_replace('/[^a-zA-ZÀ-ÿ\s]/', ' ', $text);
            break;
        case 'DOC':
        case 'DOCX':
            $zip = new ZipArchive();
            if ($zip->open($path) === true) {
                $xml = $zip->getFromName('word/document.xml');
                $zip->close();
                if ($xml) $text = strip_tags($xml);
            }
            if (empty($text)) {
                $text = preg_replace('/[^a-zA-ZÀ-ÿ\s]/', ' ', file_get_contents($path));
            }
            break;
    }
    return trim(preg_replace('/\s+/', ' ', $text));
}

// ── Email automatique ───────────────────────────────────────────
// Envoi simple via Gmail SMTP (ou autre fournisseur)
// Config dans system_configuration : smtp_host, smtp_port, smtp_user, smtp_pass
function sendValidationEmail(array $row, string $status, string $lang, bool $isLastAttempt = false): void {
    $to      = $row['student_email'] ?? '';
    $name    = trim(($row['first_name'] ?? '') . ' ' . ($row['last_name'] ?? ''));
    $project = $row['project_title'] ?? '';
    $lexical    = round((float)($row['lexical_score']    ?? 0), 1);
    $semantic   = round((float)($row['semantic_score']   ?? 0), 1);
    $structural = round((float)($row['structural_score'] ?? 0), 1);
    $global     = round((float)($row['global_score']     ?? 0), 1);

    if (empty($to)) return;

    if ($status === 'VALIDATED') {
        if ($lang === 'en') {
            $subject = "Your report has been validated";
            $body =
                "Dear {$name},\n\n" .
                "Your report titled \"{$project}\" has been successfully validated by your instructor.\n\n" .
                "Plagiarism Score Summary:\n" .
                "  Lexical Score    : {$lexical}%\n" .
                "  Semantic Score   : {$semantic}%\n" .
                "  Structural Score : {$structural}%\n" .
                "  Global Score     : {$global}%\n\n" .
                "Congratulations.\n\n" .
                "Best regards\nAcademic Administration";
        } else {
            $subject = "Votre rapport a été validé";
            $body =
                "Cher/Chère {$name},\n\n" .
                "Votre rapport intitulé \"{$project}\" a été validé par votre enseignant.\n\n" .
                "Résumé des scores de plagiat :\n" .
                "  Score lexical      : {$lexical}%\n" .
                "  Score sémantique   : {$semantic}%\n" .
                "  Score structurel   : {$structural}%\n" .
                "  Score global       : {$global}%\n\n" .
                "Félicitations.\n\n" .
                "Cordialement\nAdministration académique";
        }
    } else {
        // REJECTED — message différent si c'est la dernière tentative
        $resubmitMsg = $isLastAttempt
            ? ($lang === 'en'
                ? "You have exceeded the maximum number of submission attempts."
                : "Vous avez dépassé la limite de soumissions autorisées.")
            : ($lang === 'en'
                ? "Please revise your report and resubmit it."
                : "Veuillez corriger votre rapport et le soumettre à nouveau.");

        if ($lang === 'en') {
            $subject = "Report Rejected – Plagiarism detected";
            $body =
                "Dear {$name},\n\n" .
                "Your report \"{$project}\" has been rejected after plagiarism analysis.\n\n" .
                "Plagiarism Score Summary:\n" .
                "  Lexical Score    : {$lexical}%\n" .
                "  Semantic Score   : {$semantic}%\n" .
                "  Structural Score : {$structural}%\n" .
                "  Global Score     : {$global}%\n\n" .
                $resubmitMsg . "\n\n" .
                "Regards\nAcademic Administration";
        } else {
            $subject = "Rapport refusé – Plagiat détecté";
            $body =
                "Cher/Chère {$name},\n\n" .
                "Votre rapport intitulé \"{$project}\" a été refusé après analyse de plagiat.\n\n" .
                "Résumé des scores de plagiat :\n" .
                "  Score lexical      : {$lexical}%\n" .
                "  Score sémantique   : {$semantic}%\n" .
                "  Score structurel   : {$structural}%\n" .
                "  Score global       : {$global}%\n\n" .
                $resubmitMsg . "\n\n" .
                "Cordialement\nAdministration académique";
        }
    }

    // Lire les paramètres SMTP depuis la base de données
    try {
        $db  = getDB();
        $cfg = $db->query("SELECT smtp_host, smtp_port, smtp_user, smtp_pass, smtp_from FROM system_configuration WHERE id = 1")->fetch();

        if ($cfg && !empty($cfg['smtp_host']) && !empty($cfg['smtp_user']) && !empty($cfg['smtp_pass'])) {
            smtpSend(
                host    : $cfg['smtp_host'],
                port    : (int)($cfg['smtp_port'] ?? 587),
                user    : $cfg['smtp_user'],
                pass    : $cfg['smtp_pass'],
                from    : !empty($cfg['smtp_from']) ? $cfg['smtp_from'] : $cfg['smtp_user'],
                to      : $to,
                subject : $subject,
                body    : $body
            );
            return;
        }
    } catch (Exception $e) {
        // Log silencieux — l'email ne bloque jamais le workflow principal
    }

    // Si SMTP pas configuré : mail() natif PHP (fonctionne si sendmail est installé)
    $headers = "From: noreply@plagiodetect.com\r\nContent-Type: text/plain; charset=UTF-8\r\n";
    @mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $headers);
}

// ── SMTP via socket PHP (Gmail, Outlook, etc.) ───────────────────
// Compatible Gmail avec "App Password" (mot de passe d'application)
// Activation : compte Google → Sécurité → Authentification 2 facteurs → Mots de passe des applis
function smtpSend(
    string $host, int $port,
    string $user, string $pass,
    string $from, string $to,
    string $subject, string $body
): void {
    // Connexion SSL (port 465) ou TLS/STARTTLS (port 587)
    $prefix = ($port === 465) ? 'ssl://' : 'tls://';
    $sock   = @fsockopen($prefix . $host, $port, $errno, $errstr, 15);

    // Si TLS échoue, essayer sans chiffrement (port 587 sans wrapper)
    if (!$sock && $port === 587) {
        $sock = @fsockopen($host, $port, $errno, $errstr, 15);
    }

    if (!$sock) return; // Échec silencieux

    $r = fn() => fgets($sock, 515);
    $s = fn(string $cmd) => fwrite($sock, $cmd . "\r\n");

    $r(); // Lire greeting du serveur

    $s("EHLO " . gethostname());
    while ($line = $r()) { if ($line[3] === ' ') break; }

    // STARTTLS si port 587 sans ssl://
    if ($port === 587 && !str_contains($prefix, 'ssl')) {
        $s("STARTTLS");
        $r();
        stream_socket_enable_crypto($sock, true, STREAM_CRYPTO_METHOD_TLS_CLIENT);
        $s("EHLO " . gethostname());
        while ($line = $r()) { if ($line[3] === ' ') break; }
    }

    // Authentification
    $s("AUTH LOGIN");
    $r();
    $s(base64_encode($user));
    $r();
    $s(base64_encode($pass));
    $auth = $r();

    if (!str_starts_with(trim($auth), '235')) {
        fclose($sock);
        return; // Authentification échouée
    }

    $s("MAIL FROM:<{$from}>");
    $r();
    $s("RCPT TO:<{$to}>");
    $r();
    $s("DATA");
    $r();

    $encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $date = date('r');
    $message =
        "Date: {$date}\r\n" .
        "From: PlagioDetect <{$from}>\r\n" .
        "To: {$to}\r\n" .
        "Subject: {$encodedSubject}\r\n" .
        "Content-Type: text/plain; charset=UTF-8\r\n" .
        "MIME-Version: 1.0\r\n" .
        "\r\n" .
        $body . "\r\n.";

    $s($message);
    $r();
    $s("QUIT");
    fclose($sock);
}
