-- ============================================================
-- PlagioDetect — Script de création de la base de données MySQL
-- Compatible PHPMyAdmin — InnoDB — UTF8MB4
-- ============================================================

CREATE DATABASE IF NOT EXISTS plagiodetect
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE plagiodetect;

-- ────────────────────────────────────────────────────────────
-- Table : users
-- Stocke tous les utilisateurs (admin, enseignants, étudiants)
-- ────────────────────────────────────────────────────────────
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL COMMENT 'Mot de passe haché (bcrypt)',
  role ENUM('ADMIN','TEACHER','STUDENT') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role),
  INDEX idx_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ────────────────────────────────────────────────────────────
-- Table : promotions
-- Représente une promotion universitaire (ex: L3 Informatique 2024-2025)
-- ────────────────────────────────────────────────────────────
CREATE TABLE promotions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  level VARCHAR(20) NOT NULL COMMENT 'Niveau : L3, M1, M2...',
  field VARCHAR(100) NOT NULL COMMENT 'Filière : Informatique, IA...',
  academic_year VARCHAR(20) NOT NULL COMMENT 'Année académique : 2024-2025',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_promotions_year (academic_year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ────────────────────────────────────────────────────────────
-- Table : students
-- Profil étudiant, lié à un utilisateur et une promotion
-- ────────────────────────────────────────────────────────────
CREATE TABLE students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  student_number VARCHAR(50) NOT NULL UNIQUE,
  promotion_id INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (promotion_id) REFERENCES promotions(id) ON DELETE SET NULL,
  INDEX idx_students_promotion (promotion_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ────────────────────────────────────────────────────────────
-- Table : teachers
-- Profil enseignant, lié à un utilisateur
-- ────────────────────────────────────────────────────────────
CREATE TABLE teachers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  department VARCHAR(100) DEFAULT NULL,
  specialization VARCHAR(150) DEFAULT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ────────────────────────────────────────────────────────────
-- Table : modules
-- Modules d'enseignement, assignés à une promotion et un enseignant
-- ────────────────────────────────────────────────────────────
CREATE TABLE modules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  description TEXT DEFAULT NULL,
  promotion_id INT DEFAULT NULL,
  teacher_id INT DEFAULT NULL,
  FOREIGN KEY (promotion_id) REFERENCES promotions(id) ON DELETE SET NULL,
  FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE SET NULL,
  INDEX idx_modules_promotion (promotion_id),
  INDEX idx_modules_teacher (teacher_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ────────────────────────────────────────────────────────────
-- Table : projects
-- Projets créés par les enseignants pour une promotion
-- ────────────────────────────────────────────────────────────
CREATE TABLE projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT DEFAULT NULL,
  module_id INT NOT NULL,
  promotion_id INT NOT NULL,
  deadline DATE DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE,
  FOREIGN KEY (promotion_id) REFERENCES promotions(id) ON DELETE CASCADE,
  INDEX idx_projects_module (module_id),
  INDEX idx_projects_promotion (promotion_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ────────────────────────────────────────────────────────────
-- Table : reports
-- Rapports soumis par les étudiants pour un projet
-- ────────────────────────────────────────────────────────────
CREATE TABLE reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  project_id INT NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  file_type ENUM('TXT','DOC','PDF') NOT NULL,
  word_count INT DEFAULT 0,
  submission_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  status ENUM('PENDING','IN_REVIEW','VALIDATED','REJECTED') DEFAULT 'PENDING',
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  INDEX idx_reports_student (student_id),
  INDEX idx_reports_project (project_id),
  INDEX idx_reports_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ────────────────────────────────────────────────────────────
-- Table : ai_models
-- Modèles d'IA utilisés pour la détection de plagiat
-- ────────────────────────────────────────────────────────────
CREATE TABLE ai_models (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  type ENUM('MACHINE_LEARNING','DEEP_LEARNING') NOT NULL,
  plagiarism_type ENUM('LEXICAL','SEMANTIC','STRUCTURAL','GLOBAL') NOT NULL,
  algorithm VARCHAR(100) DEFAULT NULL,
  dataset_used VARCHAR(100) DEFAULT NULL COMMENT 'Ex: PAN-2011, PAN-2013...',
  model_file_path VARCHAR(255) DEFAULT NULL,
  is_active BOOLEAN DEFAULT FALSE,
  accuracy FLOAT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ai_models_type (type),
  INDEX idx_ai_models_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ────────────────────────────────────────────────────────────
-- Table : plagiarism_analyses
-- Résultats d'analyse de plagiat pour un rapport
-- ────────────────────────────────────────────────────────────
CREATE TABLE plagiarism_analyses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  report_id INT NOT NULL,
  lexical_score FLOAT DEFAULT 0,
  semantic_score FLOAT DEFAULT 0,
  structural_score FLOAT DEFAULT 0,
  global_score FLOAT DEFAULT 0,
  model_used ENUM('MACHINE_LEARNING','DEEP_LEARNING') DEFAULT NULL,
  model_id INT DEFAULT NULL,
  suspicious_segments JSON DEFAULT NULL COMMENT 'Segments de texte suspects au format JSON',
  analysis_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
  FOREIGN KEY (model_id) REFERENCES ai_models(id) ON DELETE SET NULL,
  INDEX idx_analyses_report (report_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ────────────────────────────────────────────────────────────
-- Table : notifications
-- Notifications envoyées aux utilisateurs
-- ────────────────────────────────────────────────────────────
CREATE TABLE notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  message TEXT NOT NULL,
  type ENUM('NEW_PROJECT','REPORT_SUBMITTED','REPORT_VALIDATED','REPORT_REJECTED') NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notifications_user (user_id),
  INDEX idx_notifications_read (is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ────────────────────────────────────────────────────────────
-- Table : system_configuration
-- Configuration globale du système (ligne unique, id=1)
-- ────────────────────────────────────────────────────────────
CREATE TABLE system_configuration (
  id INT PRIMARY KEY DEFAULT 1,
  minimum_words_per_report INT DEFAULT 3000 COMMENT 'Nombre minimum de mots par rapport',
  lexical_threshold FLOAT DEFAULT 30.0 COMMENT 'Seuil de plagiat lexical (%)',
  semantic_threshold FLOAT DEFAULT 25.0 COMMENT 'Seuil de plagiat sémantique (%)',
  structural_threshold FLOAT DEFAULT 35.0 COMMENT 'Seuil de plagiat structurel (%)',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Données initiales
-- ============================================================

-- Compte administrateur par défaut
-- Mot de passe : admin123 (à hacher avec bcrypt côté backend)
INSERT INTO users (first_name, last_name, email, password, role)
VALUES ('Admin', 'System', 'admin@plagiodetect.com', '$2y$10$PLACEHOLDER_BCRYPT_HASH', 'ADMIN');

-- Configuration système par défaut
INSERT INTO system_configuration (id, minimum_words_per_report, lexical_threshold, semantic_threshold, structural_threshold)
VALUES (1, 3000, 30.0, 25.0, 35.0);
