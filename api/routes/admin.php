<?php
// ================================================================
// routes/admin.php — Routes réservées à l'administrateur
// ================================================================

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../helpers/response.php';

function handleAdmin(string $method, string $resource, string $id, string $action): void {
    requireAuth('ADMIN');
    $db = getDB();

    switch ($resource) {

        // ── /admin/students ──────────────────────────────────────
        case 'students':
            // PUT /admin/students/:id/transfer
            if ($method === 'PUT' && $id && $action === 'transfer') {
                $body = getJsonBody();
                requireFields($body, ['promotion_id']);
                $stmt = $db->prepare("UPDATE students SET promotion_id = ? WHERE id = ?");
                $stmt->execute([$body['promotion_id'], $id]);
                respond(['message' => msg('transferred_student')]);
            }

            // GET /admin/students
            if ($method === 'GET' && !$id) {
                $rows = $db->query("
                    SELECT s.id, s.user_id, s.student_number, s.promotion_id, s.created_at,
                           u.first_name, u.last_name, u.email
                    FROM students s
                    JOIN users u ON u.id = s.user_id
                    ORDER BY u.last_name, u.first_name
                ")->fetchAll();
                respond($rows);
            }

            // POST /admin/students
            if ($method === 'POST') {
                $body = getJsonBody();
                requireFields($body, ['first_name', 'last_name', 'email', 'password', 'student_number']);

                // Vérifier unicité email
                $check = $db->prepare("SELECT id FROM users WHERE email = ?");
                $check->execute([$body['email']]);
                if ($check->fetch()) respondError(msg('email_taken'), 409);

                $db->beginTransaction();
                try {
                    $stmt = $db->prepare("INSERT INTO users (first_name, last_name, email, password, role) VALUES (?,?,?,?,?)");
                    $stmt->execute([
                        $body['first_name'], $body['last_name'], $body['email'],
                        password_hash($body['password'], PASSWORD_BCRYPT), 'STUDENT'
                    ]);
                    $userId = $db->lastInsertId();

                    $stmt = $db->prepare("INSERT INTO students (user_id, student_number, promotion_id) VALUES (?,?,?)");
                    $stmt->execute([$userId, $body['student_number'], $body['promotion_id'] ?? null]);
                    $studentId = $db->lastInsertId();

                    $db->commit();
                    respond(['id' => (string)$studentId, 'user_id' => (string)$userId, ...$body], 201);
                } catch (Exception $e) {
                    $db->rollBack();
                    respondError('Erreur lors de la création : ' . $e->getMessage(), 500);
                }
            }

            // PUT /admin/students/:id
            if ($method === 'PUT' && $id && !$action) {
                $body = getJsonBody();
                if (!empty($body['first_name']) || !empty($body['last_name']) || !empty($body['email'])) {
                    $stmt = $db->prepare("
                        UPDATE users u JOIN students s ON s.user_id = u.id
                        SET u.first_name = COALESCE(?, u.first_name),
                            u.last_name  = COALESCE(?, u.last_name),
                            u.email      = COALESCE(?, u.email)
                        WHERE s.id = ?
                    ");
                    $stmt->execute([$body['first_name'] ?? null, $body['last_name'] ?? null, $body['email'] ?? null, $id]);
                }
                if (!empty($body['student_number']) || isset($body['promotion_id'])) {
                    $stmt = $db->prepare("
                        UPDATE students SET
                            student_number = COALESCE(?, student_number),
                            promotion_id   = COALESCE(?, promotion_id)
                        WHERE id = ?
                    ");
                    $stmt->execute([$body['student_number'] ?? null, $body['promotion_id'] ?? null, $id]);
                }
                respond(['message' => msg('updated_student')]);
            }

            // DELETE /admin/students/:id
            if ($method === 'DELETE' && $id) {
                // Cascade supprime aussi la ligne students via FK
                $stmt = $db->prepare("DELETE u FROM users u JOIN students s ON s.user_id = u.id WHERE s.id = ?");
                $stmt->execute([$id]);
                respond(['message' => msg('deleted_student')]);
            }
            break;

        // ── /admin/teachers ──────────────────────────────────────
        case 'teachers':
            if ($method === 'GET' && !$id) {
                $rows = $db->query("
                    SELECT t.id, t.user_id, t.department, t.specialization,
                           u.first_name, u.last_name, u.email
                    FROM teachers t
                    JOIN users u ON u.id = t.user_id
                    ORDER BY u.last_name, u.first_name
                ")->fetchAll();
                respond($rows);
            }

            if ($method === 'POST') {
                $body = getJsonBody();
                requireFields($body, ['first_name', 'last_name', 'email', 'password']);

                $check = $db->prepare("SELECT id FROM users WHERE email = ?");
                $check->execute([$body['email']]);
                if ($check->fetch()) respondError(msg('email_taken'), 409);

                $db->beginTransaction();
                try {
                    $stmt = $db->prepare("INSERT INTO users (first_name, last_name, email, password, role) VALUES (?,?,?,?,?)");
                    $stmt->execute([
                        $body['first_name'], $body['last_name'], $body['email'],
                        password_hash($body['password'], PASSWORD_BCRYPT), 'TEACHER'
                    ]);
                    $userId = $db->lastInsertId();

                    $stmt = $db->prepare("INSERT INTO teachers (user_id, department, specialization) VALUES (?,?,?)");
                    $stmt->execute([$userId, $body['department'] ?? null, $body['specialization'] ?? null]);
                    $teacherId = $db->lastInsertId();

                    $db->commit();
                    respond(['id' => (string)$teacherId, 'user_id' => (string)$userId, ...$body], 201);
                } catch (Exception $e) {
                    $db->rollBack();
                    respondError('Erreur lors de la création : ' . $e->getMessage(), 500);
                }
            }

            if ($method === 'PUT' && $id && !$action) {
                $body = getJsonBody();
                $stmt = $db->prepare("
                    UPDATE users u JOIN teachers t ON t.user_id = u.id
                    SET u.first_name    = COALESCE(?, u.first_name),
                        u.last_name     = COALESCE(?, u.last_name),
                        u.email         = COALESCE(?, u.email),
                        t.department    = COALESCE(?, t.department),
                        t.specialization = COALESCE(?, t.specialization)
                    WHERE t.id = ?
                ");
                $stmt->execute([
                    $body['first_name'] ?? null, $body['last_name'] ?? null,
                    $body['email'] ?? null, $body['department'] ?? null,
                    $body['specialization'] ?? null, $id
                ]);
                respond(['message' => msg('updated_teacher')]);
            }

            if ($method === 'DELETE' && $id) {
                $stmt = $db->prepare("DELETE u FROM users u JOIN teachers t ON t.user_id = u.id WHERE t.id = ?");
                $stmt->execute([$id]);
                respond(['message' => msg('deleted_teacher')]);
            }
            break;

        // ── /admin/promotions ─────────────────────────────────────
        case 'promotions':
            if ($method === 'GET') {
                $rows = $db->query("SELECT * FROM promotions ORDER BY academic_year DESC, level")->fetchAll();
                respond($rows);
            }
            if ($method === 'POST') {
                $body = getJsonBody();
                requireFields($body, ['level', 'field', 'academic_year']);
                $stmt = $db->prepare("INSERT INTO promotions (level, field, academic_year) VALUES (?,?,?)");
                $stmt->execute([$body['level'], $body['field'], $body['academic_year']]);
                respond(['id' => (string)$db->lastInsertId(), ...$body], 201);
            }
            if ($method === 'PUT' && $id) {
                $body = getJsonBody();
                $stmt = $db->prepare("UPDATE promotions SET level=COALESCE(?,level), field=COALESCE(?,field), academic_year=COALESCE(?,academic_year) WHERE id=?");
                $stmt->execute([$body['level'] ?? null, $body['field'] ?? null, $body['academic_year'] ?? null, $id]);
                respond(['message' => msg('updated_promotion')]);
            }
            if ($method === 'DELETE' && $id) {
                $db->prepare("DELETE FROM promotions WHERE id = ?")->execute([$id]);
                respond(['message' => msg('deleted_promotion')]);
            }
            break;

        // ── /admin/modules ────────────────────────────────────────
        case 'modules':
            // PUT /admin/modules/:id/assign-teacher
            if ($method === 'PUT' && $id && $action === 'assign-teacher') {
                $body = getJsonBody();
                requireFields($body, ['teacher_id']);
                $db->prepare("UPDATE modules SET teacher_id = ? WHERE id = ?")->execute([$body['teacher_id'], $id]);
                respond(['message' => msg('teacher_assigned')]);
            }

            if ($method === 'GET') {
                $rows = $db->query("
                    SELECT m.*, p.level, p.field, p.academic_year,
                           u.first_name AS teacher_first_name, u.last_name AS teacher_last_name
                    FROM modules m
                    LEFT JOIN promotions p ON p.id = m.promotion_id
                    LEFT JOIN teachers t ON t.id = m.teacher_id
                    LEFT JOIN users u ON u.id = t.user_id
                    ORDER BY m.name
                ")->fetchAll();
                respond($rows);
            }
            if ($method === 'POST') {
                $body = getJsonBody();
                requireFields($body, ['name', 'promotion_id']);
                $stmt = $db->prepare("INSERT INTO modules (name, description, promotion_id, teacher_id) VALUES (?,?,?,?)");
                $stmt->execute([$body['name'], $body['description'] ?? null, $body['promotion_id'], $body['teacher_id'] ?? null]);
                respond(['id' => (string)$db->lastInsertId(), ...$body], 201);
            }
            if ($method === 'PUT' && $id && !$action) {
                $body = getJsonBody();
                $stmt = $db->prepare("UPDATE modules SET name=COALESCE(?,name), description=COALESCE(?,description), promotion_id=COALESCE(?,promotion_id), teacher_id=COALESCE(?,teacher_id) WHERE id=?");
                $stmt->execute([$body['name'] ?? null, $body['description'] ?? null, $body['promotion_id'] ?? null, $body['teacher_id'] ?? null, $id]);
                respond(['message' => msg('updated_module')]);
            }
            if ($method === 'DELETE' && $id) {
                $db->prepare("DELETE FROM modules WHERE id = ?")->execute([$id]);
                respond(['message' => msg('deleted_module')]);
            }
            break;

        // ── /admin/config ─────────────────────────────────────────
        case 'config':
            if ($method === 'GET') {
                $row = $db->query("SELECT * FROM system_configuration WHERE id = 1")->fetch();
                respond($row ?: ['message' => 'Configuration introuvable.']);
            }
            if ($method === 'PUT') {
                $body = getJsonBody();
                $stmt = $db->prepare("
                    UPDATE system_configuration SET
                        minimum_words_per_report = COALESCE(?, minimum_words_per_report),
                        lexical_threshold        = COALESCE(?, lexical_threshold),
                        semantic_threshold       = COALESCE(?, semantic_threshold),
                        structural_threshold     = COALESCE(?, structural_threshold),
                        model_api_url            = COALESCE(?, model_api_url),
                        smtp_host                = COALESCE(?, smtp_host),
                        smtp_port                = COALESCE(?, smtp_port),
                        smtp_user                = COALESCE(?, smtp_user),
                        smtp_pass                = COALESCE(?, smtp_pass),
                        smtp_from                = COALESCE(?, smtp_from)
                    WHERE id = 1
                ");
                $stmt->execute([
                    $body['minimum_words_per_report'] ?? null,
                    $body['lexical_threshold']        ?? null,
                    $body['semantic_threshold']       ?? null,
                    $body['structural_threshold']     ?? null,
                    $body['model_api_url']            ?? null,
                    $body['smtp_host']                ?? null,
                    isset($body['smtp_port']) ? (int)$body['smtp_port'] : null,
                    $body['smtp_user']                ?? null,
                    $body['smtp_pass']                ?? null,
                    $body['smtp_from']                ?? null,
                ]);
                respond(['message' => msg('config_updated')]);
            }
            break;

        // ── /admin/reports ────────────────────────────────────────
        case 'reports':
            if ($method === 'GET') {
                $rows = $db->query("
                    SELECT r.id, r.student_id, r.project_id, r.file_path, r.file_type,
                           r.word_count, r.submission_date, r.status,
                           u.first_name, u.last_name,
                           p.title AS project_title,
                           pa.global_score, pa.lexical_score, pa.semantic_score, pa.structural_score
                    FROM reports r
                    JOIN students s ON s.id = r.student_id
                    JOIN users u    ON u.id = s.user_id
                    JOIN projects p ON p.id = r.project_id
                    LEFT JOIN plagiarism_analyses pa ON pa.report_id = r.id
                    ORDER BY r.submission_date DESC
                ")->fetchAll();
                respond($rows);
            }
            break;

        // ── /admin/stats ──────────────────────────────────────────
        case 'stats':
            if ($method === 'GET') {
                $totalStudents  = $db->query("SELECT COUNT(*) FROM students")->fetchColumn();
                $totalTeachers  = $db->query("SELECT COUNT(*) FROM teachers")->fetchColumn();
                $totalReports   = $db->query("SELECT COUNT(*) FROM reports")->fetchColumn();
                $totalProjects  = $db->query("SELECT COUNT(*) FROM projects")->fetchColumn();
                $validated      = $db->query("SELECT COUNT(*) FROM reports WHERE status='VALIDATED'")->fetchColumn();
                $rejected       = $db->query("SELECT COUNT(*) FROM reports WHERE status='REJECTED'")->fetchColumn();
                $pending        = $db->query("SELECT COUNT(*) FROM reports WHERE status='PENDING'")->fetchColumn();
                $inReview       = $db->query("SELECT COUNT(*) FROM reports WHERE status='IN_REVIEW'")->fetchColumn();

                // Étudiants par promotion
                $studentsPerPromo = $db->query("
                    SELECT CONCAT(p.level,' ',p.field) AS name, COUNT(s.id) AS count
                    FROM promotions p
                    LEFT JOIN students s ON s.promotion_id = p.id
                    GROUP BY p.id, p.level, p.field
                    ORDER BY count DESC
                ")->fetchAll();

                // Distribution des scores de plagiat
                $scoreDistrib = [
                    ['range' => '0-10%',  'count' => 0],
                    ['range' => '10-20%', 'count' => 0],
                    ['range' => '20-30%', 'count' => 0],
                    ['range' => '30-40%', 'count' => 0],
                    ['range' => '40-50%', 'count' => 0],
                    ['range' => '50%+',   'count' => 0],
                ];
                $scores = $db->query("SELECT global_score FROM plagiarism_analyses")->fetchAll();
                foreach ($scores as $s) {
                    $score = (float)$s['global_score'];
                    if ($score < 10)       $scoreDistrib[0]['count']++;
                    elseif ($score < 20)   $scoreDistrib[1]['count']++;
                    elseif ($score < 30)   $scoreDistrib[2]['count']++;
                    elseif ($score < 40)   $scoreDistrib[3]['count']++;
                    elseif ($score < 50)   $scoreDistrib[4]['count']++;
                    else                   $scoreDistrib[5]['count']++;
                }

                // Tendances mensuelles
                $trends = $db->query("
                    SELECT DATE_FORMAT(analysis_date,'%b') AS month,
                           AVG(lexical_score) AS lexical,
                           AVG(semantic_score) AS semantic,
                           AVG(structural_score) AS structural
                    FROM plagiarism_analyses
                    WHERE analysis_date >= DATE_SUB(NOW(), INTERVAL 7 MONTH)
                    GROUP BY YEAR(analysis_date), MONTH(analysis_date)
                    ORDER BY analysis_date
                ")->fetchAll();

                respond([
                    'totalStudents'  => (int)$totalStudents,
                    'totalTeachers'  => (int)$totalTeachers,
                    'totalReports'   => (int)$totalReports,
                    'totalProjects'  => (int)$totalProjects,
                    'validated'      => (int)$validated,
                    'rejected'       => (int)$rejected,
                    'pending'        => (int)$pending,
                    'inReview'       => (int)$inReview,
                    'studentsPerPromotion'       => $studentsPerPromo,
                    'plagiarismScoreDistribution' => $scoreDistrib,
                    'plagiarismTrends'            => $trends,
                    'reportStatusData' => [
                        ['name' => 'Validés',     'value' => (int)$validated, 'fill' => 'hsl(142,60%,40%)'],
                        ['name' => 'Rejetés',     'value' => (int)$rejected,  'fill' => 'hsl(0,72%,51%)'],
                        ['name' => 'En attente',  'value' => (int)$pending,   'fill' => 'hsl(38,92%,50%)'],
                        ['name' => 'En révision', 'value' => (int)$inReview,  'fill' => 'hsl(220,70%,55%)'],
                    ],
                ]);
            }
            break;

        default:
            respondError(msg('not_found'), 404);
    }
}
