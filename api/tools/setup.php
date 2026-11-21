<?php
// ================================================================
// tools/setup.php — Outil de configuration initiale
// Accéder via : http://localhost/plagiodetect/api/tools/setup.php
// SUPPRIMER CE FICHIER après utilisation en production !
// ================================================================

require_once __DIR__ . '/../config/database.php';

$message = '';
$error   = '';

// ── Générer un hash bcrypt ────────────────────────────────────────
$adminHash   = password_hash('admin123',   PASSWORD_BCRYPT);
$teacherHash = password_hash('teacher123', PASSWORD_BCRYPT);
$studentHash = password_hash('student123', PASSWORD_BCRYPT);

// ── Action : insérer les comptes de démo ─────────────────────────
if (isset($_GET['action']) && $_GET['action'] === 'seed') {
    try {
        $db = getDB();

        // Reset propre
        $db->exec("DELETE FROM notifications");
        $db->exec("DELETE FROM plagiarism_analyses");
        $db->exec("DELETE FROM reports");
        $db->exec("DELETE FROM projects");
        $db->exec("DELETE FROM modules");
        $db->exec("DELETE FROM students");
        $db->exec("DELETE FROM teachers");
        $db->exec("DELETE FROM promotions");
        $db->exec("DELETE FROM users");
        $db->exec("ALTER TABLE users AUTO_INCREMENT = 1");

        // Admin
        $db->prepare("INSERT INTO users (first_name, last_name, email, password, role) VALUES (?,?,?,?,?)")
           ->execute(['Admin', 'System', 'admin@plagiodetect.com', $adminHash, 'ADMIN']);

        // Enseignant
        $db->prepare("INSERT INTO users (first_name, last_name, email, password, role) VALUES (?,?,?,?,?)")
           ->execute(['Jean', 'Dupont', 'teacher@plagiodetect.com', $teacherHash, 'TEACHER']);
        $teacherUserId = $db->lastInsertId();
        $db->prepare("INSERT INTO teachers (user_id, department, specialization) VALUES (?,?,?)")
           ->execute([$teacherUserId, 'Informatique', 'IA & Machine Learning']);
        $teacherId = $db->lastInsertId();

        // Étudiant
        $db->prepare("INSERT INTO users (first_name, last_name, email, password, role) VALUES (?,?,?,?,?)")
           ->execute(['Marie', 'Martin', 'student@plagiodetect.com', $studentHash, 'STUDENT']);
        $studentUserId = $db->lastInsertId();

        // Promotion
        $db->prepare("INSERT INTO promotions (level, field, academic_year) VALUES (?,?,?)")
           ->execute(['L3', 'Informatique', '2024-2025']);
        $promotionId = $db->lastInsertId();

        // Lier l'étudiant à la promotion
        $db->prepare("INSERT INTO students (user_id, student_number, promotion_id) VALUES (?,?,?)")
           ->execute([$studentUserId, 'STU001', $promotionId]);

        // Module
        $db->prepare("INSERT INTO modules (name, description, promotion_id, teacher_id) VALUES (?,?,?,?)")
           ->execute(['Intelligence Artificielle', 'Introduction à l\'IA et au Machine Learning', $promotionId, $teacherId]);
        $moduleId = $db->lastInsertId();

        // Projet
        $db->prepare("INSERT INTO projects (title, description, module_id, promotion_id, deadline) VALUES (?,?,?,?,?)")
           ->execute(['Projet NLP', 'Analyse de texte avec le traitement du langage naturel', $moduleId, $promotionId, '2025-06-30']);

        // Config système
        $db->exec("DELETE FROM system_configuration");
        $db->exec("INSERT INTO system_configuration (id, minimum_words_per_report, lexical_threshold, semantic_threshold, structural_threshold) VALUES (1, 3000, 30.0, 25.0, 35.0)");

        $message = "✅ Base de données initialisée avec succès ! Vous pouvez maintenant vous connecter.";
    } catch (Exception $e) {
        $error = "❌ Erreur : " . $e->getMessage();
    }
}

// ── Action : corriger uniquement le mot de passe admin ───────────
if (isset($_GET['action']) && $_GET['action'] === 'fix_password') {
    try {
        $db = getDB();
        $stmt = $db->prepare("UPDATE users SET password = ? WHERE email = 'admin@plagiodetect.com'");
        $stmt->execute([$adminHash]);
        $message = "✅ Mot de passe admin mis à jour. Connectez-vous avec : admin@plagiodetect.com / admin123";
    } catch (Exception $e) {
        $error = "❌ Erreur : " . $e->getMessage();
    }
}
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>PlagioDetect — Setup</title>
    <style>
        body { font-family: system-ui; max-width: 700px; margin: 40px auto; padding: 20px; background: #0f172a; color: #e2e8f0; }
        h1   { color: #60a5fa; }
        h2   { color: #94a3b8; font-size: 1rem; font-weight: normal; margin-top: 0; }
        .card { background: #1e293b; border-radius: 12px; padding: 24px; margin: 20px 0; }
        .btn  { display: inline-block; padding: 10px 20px; border-radius: 8px; text-decoration: none;
                font-weight: bold; margin: 6px 4px; cursor: pointer; }
        .btn-blue { background: #3b82f6; color: white; }
        .btn-green { background: #22c55e; color: white; }
        .btn-red   { background: #ef4444; color: white; }
        .ok  { background: #14532d; border: 1px solid #22c55e; padding: 12px; border-radius: 8px; }
        .err { background: #450a0a; border: 1px solid #ef4444; padding: 12px; border-radius: 8px; }
        code { background: #334155; padding: 2px 6px; border-radius: 4px; font-size: 0.9em; }
        table { width: 100%; border-collapse: collapse; }
        td, th { padding: 8px 12px; border: 1px solid #334155; text-align: left; }
        th { background: #334155; }
    </style>
</head>
<body>
    <h1>🔧 PlagioDetect — Setup</h1>
    <h2>Outil de configuration initiale — à supprimer après utilisation</h2>

    <?php if ($message): ?>
        <div class="ok"><?= htmlspecialchars($message) ?></div>
    <?php endif; ?>
    <?php if ($error): ?>
        <div class="err"><?= htmlspecialchars($error) ?></div>
    <?php endif; ?>

    <div class="card">
        <h3>🚀 Initialisation rapide (recommandé)</h3>
        <p>Recrée tous les comptes de démo avec les bons mots de passe et insère des données initiales.</p>
        <p><strong>⚠️ Efface toutes les données existantes !</strong></p>
        <a class="btn btn-green" href="?action=seed">Initialiser la base de données</a>
    </div>

    <div class="card">
        <h3>🔑 Corriger uniquement le mot de passe admin</h3>
        <p>Si la base de données contient déjà des données, utilisez ceci pour corriger uniquement le hash du mot de passe admin.</p>
        <a class="btn btn-blue" href="?action=fix_password">Corriger le mot de passe admin</a>
    </div>

    <div class="card">
        <h3>📋 Comptes après initialisation</h3>
        <table>
            <tr><th>Rôle</th><th>Email</th><th>Mot de passe</th></tr>
            <tr><td>Administrateur</td><td><code>admin@plagiodetect.com</code></td><td><code>admin123</code></td></tr>
            <tr><td>Enseignant</td><td><code>teacher@plagiodetect.com</code></td><td><code>teacher123</code></td></tr>
            <tr><td>Étudiant</td><td><code>student@plagiodetect.com</code></td><td><code>student123</code></td></tr>
        </table>
    </div>

    <div class="card">
        <h3>🔍 Test de connexion à la base de données</h3>
        <?php
        try {
            $db = getDB();
            $users = $db->query("SELECT COUNT(*) FROM users")->fetchColumn();
            echo "<p>✅ Connexion MySQL OK — <strong>$users utilisateur(s)</strong> dans la base.</p>";
        } catch (Exception $e) {
            echo "<p class='err'>❌ " . htmlspecialchars($e->getMessage()) . "</p>";
        }
        ?>
    </div>

    <div class="card" style="border: 1px solid #ef4444;">
        <h3>⚠️ Sécurité</h3>
        <p>Supprimez ce fichier <code>tools/setup.php</code> avant de déployer en production.</p>
    </div>
</body>
</html>
