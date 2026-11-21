-- ================================================================
-- Patch v3 — URL modèle IA + configuration SMTP
-- À exécuter dans PHPMyAdmin sur la base plagiodetect
-- ================================================================

-- Désactiver temporairement les vérifications de FK
SET FOREIGN_KEY_CHECKS = 0;

-- Ajouter les nouvelles colonnes à system_configuration
ALTER TABLE system_configuration
  ADD COLUMN IF NOT EXISTS model_api_url  VARCHAR(500) DEFAULT NULL COMMENT 'URL localtunnel du modèle IA (ex: https://xxx.loca.lt)',
  ADD COLUMN IF NOT EXISTS smtp_host      VARCHAR(200) DEFAULT NULL COMMENT 'Hôte SMTP (ex: smtp.gmail.com)',
  ADD COLUMN IF NOT EXISTS smtp_port      SMALLINT     DEFAULT 587  COMMENT 'Port SMTP (587=TLS, 465=SSL)',
  ADD COLUMN IF NOT EXISTS smtp_user      VARCHAR(200) DEFAULT NULL COMMENT 'Adresse email expéditeur',
  ADD COLUMN IF NOT EXISTS smtp_pass      VARCHAR(200) DEFAULT NULL COMMENT 'Mot de passe ou App Password',
  ADD COLUMN IF NOT EXISTS smtp_from      VARCHAR(200) DEFAULT NULL COMMENT 'Adresse FROM des emails';

-- Ajouter attempt_number à reports
ALTER TABLE reports
  ADD COLUMN IF NOT EXISTS attempt_number TINYINT DEFAULT 1;

-- Supprimer la colonne model_id de plagiarism_analyses
ALTER TABLE plagiarism_analyses
  DROP COLUMN IF EXISTS model_id;

-- Supprimer la table ai_models maintenant que la FK est retirée
DROP TABLE IF EXISTS ai_models;

-- Réactiver les vérifications de FK
SET FOREIGN_KEY_CHECKS = 1;

SELECT 'Patch appliqué avec succès.' AS status;
