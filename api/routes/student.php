<?php
// ================================================================
// routes/student.php — Routes réservées aux étudiants
// ================================================================

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../helpers/response.php';

// Dossier d'upload des rapports (chemin absolu côté serveur XAMPP)
define('UPLOAD_DIR', __DIR__ . '/../uploads/reports/');

function handleStudent(string $method, string $resource, string $id, string $action): void {
    $auth = requireAnyRole(['STUDENT', 'ADMIN']);
    $db   = getDB();

    // Trouver le student_id à partir du user_id JWT
    $studentStmt = $db->prepare("SELECT s.id, s.promotion_id FROM students s WHERE s.user_id = ?");
    $studentStmt->execute([$auth['user_id']]);
    $student = $studentStmt->fetch();
    $studentId   = $student['id'] ?? null;
    $promotionId = $student['promotion_id'] ?? null;

    switch ($resource) {

        // ── /student/modules ─────────────────────────────────────
        case 'modules':
            if ($method === 'GET') {
                $stmt = $db->prepare("
                    SELECT m.*, p.level, p.field, p.academic_year,
                           u.first_name AS teacher_first_name, u.last_name AS teacher_last_name
                    FROM modules m
                    JOIN promotions p ON p.id = m.promotion_id
                    LEFT JOIN teachers t ON t.id = m.teacher_id
                    LEFT JOIN users u ON u.id = t.user_id
                    WHERE m.promotion_id = ?
                    ORDER BY m.name
                ");
                $stmt->execute([$promotionId]);
                respond($stmt->fetchAll());
            }
            break;

        // ── /student/projects ─────────────────────────────────────
        case 'projects':
            if ($method === 'GET') {
                $stmt = $db->prepare("
                    SELECT p.*, m.name AS module_name,
                           pr.level, pr.field
                    FROM projects p
                    JOIN modules m ON m.id = p.module_id
                    JOIN promotions pr ON pr.id = p.promotion_id
                    WHERE p.promotion_id = ?
                    ORDER BY p.deadline ASC
                ");
                $stmt->execute([$promotionId]);
                respond($stmt->fetchAll());
            }
            break;

        // ── /student/reports ──────────────────────────────────────
        case 'reports':
            // GET /student/reports
            if ($method === 'GET') {
                $stmt = $db->prepare("
                    SELECT r.*, p.title AS project_title, m.name AS module_name,
                           pa.global_score, pa.lexical_score, pa.semantic_score,
                           pa.structural_score, pa.analysis_date
                    FROM reports r
                    JOIN projects p ON p.id = r.project_id
                    JOIN modules m ON m.id = p.module_id
                    LEFT JOIN plagiarism_analyses pa ON pa.report_id = r.id
                    WHERE r.student_id = ?
                    ORDER BY r.submission_date DESC
                ");
                $stmt->execute([$studentId]);
                respond($stmt->fetchAll());
            }

            // POST /student/reports — Upload de fichier
            if ($method === 'POST') {
                if (empty($_POST['project_id'])) {
                    respondError("Le champ 'project_id' est requis.", 422);
                }
                if (empty($_FILES['file'])) {
                    respondError(msg("file_none"), 422);
                }

                $projectId = $_POST['project_id'];
                $file      = $_FILES['file'];

                // Vérifier l'extension
                $ext    = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
                $allowed = ['txt', 'doc', 'docx', 'pdf'];
                if (!in_array($ext, $allowed)) {
                    respondError(msg('file_type_invalid'), 422);
                }

                // Compter les mots
                $wordCount = countWords($file['tmp_name'], $ext);

                // Vérifier le minimum de mots
                $config = $db->query("SELECT minimum_words_per_report FROM system_configuration WHERE id = 1")->fetch();
                $minWords = (int)($config['minimum_words_per_report'] ?? 3000);

                if ($wordCount < $minWords) {
                    respondError(getLang() === "en" ? "Report too short: $wordCount words detected, minimum required: $minWords." : "Rapport trop court : $wordCount mots détectés, minimum requis : $minWords.", 422);
                }

                // ── Règle des tentatives de soumission ────────────────────
                // Max 3 tentatives au total. Si un rapport est VALIDATED → plus de soumission.
                // Après un REJECTED, l'étudiant peut resoumettre (max 2 rejets = 3 tentatives).
                $attemptsStmt = $db->prepare("SELECT COUNT(*) FROM reports WHERE student_id = ? AND project_id = ?");
                $attemptsStmt->execute([$studentId, $projectId]);
                $attemptCount = (int)$attemptsStmt->fetchColumn();

                if ($attemptCount >= 3) {
                    $errMsg = getLang() === 'en'
                        ? "You have reached the maximum number of submissions (3) for this project."
                        : "Vous avez atteint le nombre maximum de soumissions (3) pour ce projet.";
                    respondError($errMsg, 409);
                }

                // Si un rapport non-rejeté existe déjà (PENDING ou IN_REVIEW ou VALIDATED) → bloquer
                $activeStmt = $db->prepare("SELECT id FROM reports WHERE student_id = ? AND project_id = ? AND status NOT IN ('REJECTED')");
                $activeStmt->execute([$studentId, $projectId]);
                if ($activeStmt->fetch()) {
                    respondError(msg("report_already_exists"), 409);
                }

                $nextAttempt = $attemptCount + 1;

                // Sauvegarder le fichier
                if (!is_dir(UPLOAD_DIR)) mkdir(UPLOAD_DIR, 0755, true);
                $fileName = uniqid('report_') . '.' . $ext;
                $filePath = UPLOAD_DIR . $fileName;
                if (!move_uploaded_file($file['tmp_name'], $filePath)) {
                    respondError(msg("file_save_error"), 500);
                }

                // Insérer en base
                $fileType = strtoupper($ext === 'docx' ? 'DOC' : $ext);
                $stmt = $db->prepare("INSERT INTO reports (student_id, project_id, file_path, file_type, word_count) VALUES (?,?,?,?,?)");
                $stmt->execute([$studentId, $projectId, 'uploads/reports/' . $fileName, $fileType, $wordCount]);
                $reportId = $db->lastInsertId();

                // Notifier l'enseignant du module
                $teacherInfo = $db->prepare("
                    SELECT t.user_id, proj.title AS project_title,
                           u_s.first_name, u_s.last_name
                    FROM projects proj
                    JOIN modules m ON m.id = proj.module_id
                    JOIN teachers t ON t.id = m.teacher_id
                    JOIN students s ON s.id = ?
                    JOIN users u_s ON u_s.id = s.user_id
                    WHERE proj.id = ?
                ");
                $teacherInfo->execute([$studentId, $projectId]);
                $info = $teacherInfo->fetch();
                if ($info) {
                    $db->prepare("INSERT INTO notifications (user_id, message, type) VALUES (?,?,?)")
                       ->execute([
                           $info['user_id'],
                           "{$info['first_name']} {$info['last_name']} a soumis un rapport pour \"{$info['project_title']}\".",
                           'REPORT_SUBMITTED'
                       ]);
                }

                respond([
                    'id'              => (string)$reportId,
                    'student_id'      => (string)$studentId,
                    'project_id'      => $projectId,
                    'file_type'       => $fileType,
                    'word_count'      => $wordCount,
                    'status'          => 'PENDING',
                    'submission_date' => date('Y-m-d H:i:s'),
                ], 201);
            }
            break;

        default:
            respondError(msg('not_found'), 404);
    }
}

// ── Extraction du nombre de mots selon le type de fichier ────────
function countWords(string $tmpPath, string $ext): int {
    $text = '';

    switch ($ext) {
        case 'txt':
            $text = file_get_contents($tmpPath);
            break;

        case 'pdf':
            // Extraction basique depuis PDF (fonctionne pour les PDF texte, pas scannés)
            $content = file_get_contents($tmpPath);
            // Extraire le texte entre les flux PDF
            preg_match_all('/stream(.*?)endstream/s', $content, $matches);
            foreach ($matches[1] as $stream) {
                // Décompresser si nécessaire
                $decoded = @gzuncompress($stream);
                $text .= $decoded ?: $stream;
            }
            // Supprimer les commandes PDF
            $text = preg_replace('/[^a-zA-ZÀ-ÿ\s]/', ' ', $text);
            break;

        case 'doc':
        case 'docx':
            // Pour DOCX : extraire word/document.xml du ZIP
            $zip = new ZipArchive();
            if ($zip->open($tmpPath) === true) {
                $xml = $zip->getFromName('word/document.xml');
                $zip->close();
                if ($xml) {
                    $text = strip_tags($xml);
                }
            }
            if (empty($text)) {
                // Fallback pour .doc legacy (extraction brute)
                $content = file_get_contents($tmpPath);
                $text = preg_replace('/[^a-zA-ZÀ-ÿ\s]/', ' ', $content);
            }
            break;
    }

    // Compter les mots
    $text = trim(preg_replace('/\s+/', ' ', $text));
    if (empty($text)) return 0;
    return str_word_count($text, 0, 'àâäéèêëîïôùûüçÀÂÄÉÈÊËÎÏÔÙÛÜÇ');
}
