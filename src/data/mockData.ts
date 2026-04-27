export const mockPromotions = [
  { id: "p1", level: "L3", field: "Informatique", academic_year: "2024-2025", created_at: "2024-09-01" },
  { id: "p2", level: "M1", field: "Informatique", academic_year: "2024-2025", created_at: "2024-09-01" },
  { id: "p3", level: "M2", field: "Intelligence Artificielle", academic_year: "2024-2025", created_at: "2024-09-01" },
  { id: "p4", level: "L3", field: "Mathématiques", academic_year: "2024-2025", created_at: "2024-09-01" },
];

export const mockStudents = [
  { id: "s1", user_id: "3", first_name: "Marie", last_name: "Martin", email: "marie@univ.fr", student_number: "STU001", promotion_id: "p1" },
  { id: "s2", user_id: "s2u", first_name: "Ahmed", last_name: "Benali", email: "ahmed@univ.fr", student_number: "STU002", promotion_id: "p1" },
  { id: "s3", user_id: "s3u", first_name: "Sophie", last_name: "Leclerc", email: "sophie@univ.fr", student_number: "STU003", promotion_id: "p2" },
  { id: "s4", user_id: "s4u", first_name: "Lucas", last_name: "Moreau", email: "lucas@univ.fr", student_number: "STU004", promotion_id: "p2" },
  { id: "s5", user_id: "s5u", first_name: "Emma", last_name: "Petit", email: "emma@univ.fr", student_number: "STU005", promotion_id: "p3" },
  { id: "s6", user_id: "s6u", first_name: "Hugo", last_name: "Roux", email: "hugo@univ.fr", student_number: "STU006", promotion_id: "p3" },
  { id: "s7", user_id: "s7u", first_name: "Léa", last_name: "Fournier", email: "lea@univ.fr", student_number: "STU007", promotion_id: "p1" },
  { id: "s8", user_id: "s8u", first_name: "Tom", last_name: "Girard", email: "tom@univ.fr", student_number: "STU008", promotion_id: "p4" },
];

export const mockTeachers = [
  { id: "t1", user_id: "2", first_name: "Jean", last_name: "Dupont", email: "jean.dupont@univ.fr", department: "Informatique", specialization: "IA & ML" },
  { id: "t2", user_id: "t2u", first_name: "Claire", last_name: "Bernard", email: "claire@univ.fr", department: "Informatique", specialization: "Bases de données" },
  { id: "t3", user_id: "t3u", first_name: "Pierre", last_name: "Leroy", email: "pierre@univ.fr", department: "Mathématiques", specialization: "Statistiques" },
];

export const mockModules = [
  { id: "m1", name: "Intelligence Artificielle", description: "Introduction à l'IA", promotion_id: "p1", teacher_id: "t1" },
  { id: "m2", name: "Bases de Données Avancées", description: "SQL, NoSQL et optimisation", promotion_id: "p1", teacher_id: "t2" },
  { id: "m3", name: "Machine Learning", description: "Algorithmes d'apprentissage", promotion_id: "p2", teacher_id: "t1" },
  { id: "m4", name: "Deep Learning", description: "Réseaux de neurones profonds", promotion_id: "p3", teacher_id: "t1" },
  { id: "m5", name: "Statistiques Appliquées", description: "Probabilités et statistiques", promotion_id: "p4", teacher_id: "t3" },
];

export const mockProjects = [
  { id: "pr1", title: "Projet NLP", description: "Analyse de texte en NLP", module_id: "m1", promotion_id: "p1", deadline: "2025-04-15", created_at: "2025-01-10" },
  { id: "pr2", title: "Optimisation BDD", description: "Optimiser les requêtes SQL", module_id: "m2", promotion_id: "p1", deadline: "2025-03-30", created_at: "2025-01-15" },
  { id: "pr3", title: "Classification d'images", description: "Classifier des images avec CNN", module_id: "m3", promotion_id: "p2", deadline: "2025-05-01", created_at: "2025-02-01" },
  { id: "pr4", title: "Transformers", description: "Implémentation d'un Transformer", module_id: "m4", promotion_id: "p3", deadline: "2025-04-20", created_at: "2025-02-10" },
];

export type ReportStatus = "PENDING" | "IN_REVIEW" | "VALIDATED" | "REJECTED";

export const mockReports = [
  { id: "r1", student_id: "s1", project_id: "pr1", file_path: "/reports/nlp_martin.pdf", file_type: "PDF" as const, word_count: 4200, submission_date: "2025-03-01", status: "VALIDATED" as ReportStatus },
  { id: "r2", student_id: "s2", project_id: "pr1", file_path: "/reports/nlp_benali.doc", file_type: "DOC" as const, word_count: 3800, submission_date: "2025-03-02", status: "REJECTED" as ReportStatus },
  { id: "r3", student_id: "s7", project_id: "pr1", file_path: "/reports/nlp_fournier.txt", file_type: "TXT" as const, word_count: 5100, submission_date: "2025-03-03", status: "PENDING" as ReportStatus },
  { id: "r4", student_id: "s1", project_id: "pr2", file_path: "/reports/bdd_martin.pdf", file_type: "PDF" as const, word_count: 3500, submission_date: "2025-03-10", status: "IN_REVIEW" as ReportStatus },
  { id: "r5", student_id: "s3", project_id: "pr3", file_path: "/reports/cnn_leclerc.pdf", file_type: "PDF" as const, word_count: 6200, submission_date: "2025-03-15", status: "VALIDATED" as ReportStatus },
  { id: "r6", student_id: "s4", project_id: "pr3", file_path: "/reports/cnn_moreau.doc", file_type: "DOC" as const, word_count: 4800, submission_date: "2025-03-16", status: "PENDING" as ReportStatus },
  { id: "r7", student_id: "s5", project_id: "pr4", file_path: "/reports/trans_petit.pdf", file_type: "PDF" as const, word_count: 7100, submission_date: "2025-03-18", status: "VALIDATED" as ReportStatus },
  { id: "r8", student_id: "s6", project_id: "pr4", file_path: "/reports/trans_roux.pdf", file_type: "PDF" as const, word_count: 5500, submission_date: "2025-03-19", status: "IN_REVIEW" as ReportStatus },
];

export const mockAnalyses = [
  { id: "a1", report_id: "r1", lexical_score: 12, semantic_score: 8, structural_score: 5, global_score: 8, model_used: "MACHINE_LEARNING" as const, analysis_date: "2025-03-02", suspicious_segments: ["Section 2.1: Similar phrasing found in reference paper", "Section 3.4: Sentence structure matches source"] },
  { id: "a2", report_id: "r2", lexical_score: 45, semantic_score: 38, structural_score: 42, global_score: 42, model_used: "DEEP_LEARNING" as const, analysis_date: "2025-03-03", suspicious_segments: ["Introduction: 80% similarity with online source", "Methodology: Nearly identical structure", "Results section: Copy-paste detected", "Conclusion: Paraphrased from source"] },
  { id: "a3", report_id: "r5", lexical_score: 6, semantic_score: 10, structural_score: 4, global_score: 7, model_used: "MACHINE_LEARNING" as const, analysis_date: "2025-03-16", suspicious_segments: ["Minor similarity in abstract"] },
  { id: "a4", report_id: "r7", lexical_score: 3, semantic_score: 5, structural_score: 2, global_score: 3, model_used: "DEEP_LEARNING" as const, analysis_date: "2025-03-19", suspicious_segments: [] },
];

export const mockNotifications = [
  { id: "n1", user_id: "3", message: "New project available: Projet NLP", type: "NEW_PROJECT", created_at: "2025-01-10T10:00:00", is_read: true },
  { id: "n2", user_id: "3", message: "Your report for Projet NLP has been validated", type: "REPORT_VALIDATED", created_at: "2025-03-05T14:30:00", is_read: false },
  { id: "n3", user_id: "2", message: "Marie Martin submitted a report for Projet NLP", type: "REPORT_SUBMITTED", created_at: "2025-03-01T09:00:00", is_read: true },
  { id: "n4", user_id: "2", message: "Ahmed Benali submitted a report for Projet NLP", type: "REPORT_SUBMITTED", created_at: "2025-03-02T11:00:00", is_read: false },
  { id: "n5", user_id: "3", message: "New project available: Optimisation BDD", type: "NEW_PROJECT", created_at: "2025-01-15T08:00:00", is_read: true },
];

export const mockSystemConfig = {
  id: "cfg1",
  minimum_words_per_report: 3000,
  lexical_threshold: 30,
  semantic_threshold: 25,
  structural_threshold: 35,
  created_at: "2024-09-01",
  updated_at: "2025-01-15",
};

// Chart data
export const plagiarismTrendsData = [
  { month: "Sep", lexical: 15, semantic: 12, structural: 8 },
  { month: "Oct", lexical: 18, semantic: 14, structural: 10 },
  { month: "Nov", lexical: 12, semantic: 16, structural: 7 },
  { month: "Dec", lexical: 20, semantic: 11, structural: 12 },
  { month: "Jan", lexical: 14, semantic: 18, structural: 9 },
  { month: "Feb", lexical: 16, semantic: 13, structural: 11 },
  { month: "Mar", lexical: 10, semantic: 9, structural: 6 },
];

export const studentsPerPromotionData = [
  { name: "L3 Info", count: 3 },
  { name: "M1 Info", count: 2 },
  { name: "M2 IA", count: 2 },
  { name: "L3 Math", count: 1 },
];

export const reportStatusData = [
  { name: "Validated", value: 3, fill: "hsl(var(--chart-validated))" },
  { name: "Rejected", value: 1, fill: "hsl(var(--chart-rejected))" },
  { name: "Pending", value: 2, fill: "hsl(var(--chart-structural))" },
  { name: "In Review", value: 2, fill: "hsl(var(--chart-lexical))" },
];

export const plagiarismScoreDistribution = [
  { range: "0-10%", count: 3 },
  { range: "10-20%", count: 1 },
  { range: "20-30%", count: 0 },
  { range: "30-40%", count: 0 },
  { range: "40-50%", count: 1 },
  { range: "50%+", count: 0 },
];
