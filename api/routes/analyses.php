<?php
// ================================================================
// routes/analyses.php — Résultats d'analyse de plagiat
// ================================================================

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../helpers/response.php';

function handleAnalyses(string $method, string $reportId): void {
    requireAuth();
    $db = getDB();

    // GET /analyses/:report_id
    if ($method === 'GET' && $reportId) {
        $stmt = $db->prepare("SELECT * FROM plagiarism_analyses WHERE report_id = ?");
        $stmt->execute([$reportId]);
        $row = $stmt->fetch();

        if (!$row) {
            respondError(msg('analysis_not_found'), 404);
        }

        // Décoder le JSON des segments suspects
        $row['suspicious_segments'] = json_decode($row['suspicious_segments'] ?? '[]', true) ?? [];

        respond($row);
    }

    respondError(msg('not_found'), 404);
}
