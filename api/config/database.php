<?php
// ================================================================
// config/database.php — Connexion MySQL
// Modifiez ces valeurs selon votre configuration XAMPP locale
// ================================================================

define('DB_HOST', 'localhost');
define('DB_NAME', 'plagiodetect');
define('DB_USER', 'root');       // Utilisateur MySQL XAMPP par défaut
define('DB_PASS', '');           // Mot de passe vide par défaut sur XAMPP
define('DB_CHARSET', 'utf8mb4');

function getDB(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET;
        $options = [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ];
        try {
            $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['message' => 'Erreur de connexion à la base de données : ' . $e->getMessage()]);
            exit;
        }
    }
    return $pdo;
}
