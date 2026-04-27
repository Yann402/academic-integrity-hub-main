const API_BASE_URL = "http://localhost/plagiodetect/api";

function getToken(): string | null {
  return localStorage.getItem("plagio-token");
}

function getStoredLang(): string {
  return localStorage.getItem("plagio-lang") || "fr";
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // Envoyer la langue choisie par l'utilisateur au backend
  headers["X-Language"] = getStoredLang();

  // Don't set Content-Type for FormData (browser sets it with boundary)
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `API Error: ${response.status}`);
  }

  return response.json();
}

function get<T>(endpoint: string): Promise<T> {
  return request<T>(endpoint);
}

function post<T>(endpoint: string, data?: unknown): Promise<T> {
  return request<T>(endpoint, {
    method: "POST",
    body: data instanceof FormData ? data : JSON.stringify(data),
  });
}

function put<T>(endpoint: string, data?: unknown): Promise<T> {
  return request<T>(endpoint, {
    method: "PUT",
    body: data ? JSON.stringify(data) : undefined,
  });
}

function del<T>(endpoint: string): Promise<T> {
  return request<T>(endpoint, { method: "DELETE" });
}

// ─── Types ───────────────────────────────────────────────────────────
export interface ApiUser {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: "ADMIN" | "TEACHER" | "STUDENT";
}

export interface LoginResponse {
  token: string;
  user: ApiUser;
}

export interface Student {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  student_number: string;
  promotion_id: string;
}

export interface Teacher {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  specialization: string;
}

export interface Promotion {
  id: string;
  level: string;
  field: string;
  academic_year: string;
  created_at: string;
}

export interface Module {
  id: string;
  name: string;
  description: string;
  promotion_id: string;
  teacher_id: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  module_id: string;
  promotion_id: string;
  deadline: string;
  created_at: string;
}

export interface Report {
  id: string;
  student_id: string;
  project_id: string;
  file_path: string;
  file_type: "TXT" | "DOC" | "PDF";
  word_count: number;
  submission_date: string;
  status: "PENDING" | "IN_REVIEW" | "VALIDATED" | "REJECTED";
}

export interface PlagiarismAnalysis {
  id: string;
  report_id: string;
  lexical_score: number;
  semantic_score: number;
  structural_score: number;
  global_score: number;
  model_used: "MACHINE_LEARNING" | "DEEP_LEARNING";
  suspicious_segments: string[];
  analysis_date: string;
}

export interface Notification {
  id: string;
  user_id: string;
  message: string;
  type: "NEW_PROJECT" | "REPORT_SUBMITTED" | "REPORT_VALIDATED" | "REPORT_REJECTED";
  is_read: boolean;
  created_at: string;
}

export interface SystemConfig {
  id: string;
  minimum_words_per_report: number;
  lexical_threshold: number;
  semantic_threshold: number;
  structural_threshold: number;
  model_api_url?: string;
  smtp_host?: string;
  smtp_port?: number;
  smtp_user?: string;
  smtp_pass?: string;
  smtp_from?: string;
  created_at: string;
  updated_at: string;
}

export interface AdminStats {
  totalStudents: number;
  totalTeachers: number;
  totalReports: number;
  totalProjects: number;
  validated: number;
  rejected: number;
  pending: number;
  inReview: number;
  studentsPerPromotion: { name: string; count: number }[];
  reportStatusData: { name: string; value: number; fill: string }[];
  plagiarismTrends: { month: string; lexical: number; semantic: number; structural: number }[];
  plagiarismScoreDistribution: { range: string; count: number }[];
}

export interface PromotionStats {
  averageScore: number;
  totalSubmissions: number;
  validated: number;
  rejected: number;
  pending: number;
  pieData: { name: string; value: number; fill: string }[];
  typeData: { name: string; avg: number }[];
}

// ─── API Client ──────────────────────────────────────────────────────
export const api = {
  auth: {
    login: (email: string, password: string) =>
      post<LoginResponse>("/auth/login", { email, password }),
    logout: () => post<void>("/auth/logout"),
  },

  admin: {
    getStudents: () => get<Student[]>("/admin/students"),
    createStudent: (data: Partial<Student> & { password?: string }) =>
      post<Student>("/admin/students", data),
    updateStudent: (id: string, data: Partial<Student>) =>
      put<Student>(`/admin/students/${id}`, data),
    deleteStudent: (id: string) => del<void>(`/admin/students/${id}`),

    getTeachers: () => get<Teacher[]>("/admin/teachers"),
    createTeacher: (data: Partial<Teacher> & { password?: string }) =>
      post<Teacher>("/admin/teachers", data),
    updateTeacher: (id: string, data: Partial<Teacher>) =>
      put<Teacher>(`/admin/teachers/${id}`, data),
    deleteTeacher: (id: string) => del<void>(`/admin/teachers/${id}`),

    getPromotions: () => get<Promotion[]>("/admin/promotions"),
    createPromotion: (data: Partial<Promotion>) =>
      post<Promotion>("/admin/promotions", data),
    updatePromotion: (id: string, data: Partial<Promotion>) =>
      put<Promotion>(`/admin/promotions/${id}`, data),
    deletePromotion: (id: string) => del<void>(`/admin/promotions/${id}`),
    transferStudent: (studentId: string, promotionId: string) =>
      put<void>(`/admin/students/${studentId}/transfer`, { promotion_id: promotionId }),

    getModules: () => get<Module[]>("/admin/modules"),
    createModule: (data: Partial<Module>) =>
      post<Module>("/admin/modules", data),
    updateModule: (id: string, data: Partial<Module>) =>
      put<Module>(`/admin/modules/${id}`, data),
    deleteModule: (id: string) => del<void>(`/admin/modules/${id}`),
    assignTeacher: (moduleId: string, teacherId: string) =>
      put<void>(`/admin/modules/${moduleId}/assign-teacher`, { teacher_id: teacherId }),

    getSystemConfig: () => get<SystemConfig>("/admin/config"),
    updateSystemConfig: (data: Partial<SystemConfig>) =>
      put<SystemConfig>("/admin/config", data),

    getStats: () => get<AdminStats>("/admin/stats"),
    getAllReports: () => get<any[]>("/admin/reports"),
  },

  teacher: {
    getModules: () => get<Module[]>("/teacher/modules"),
    getProjects: () => get<Project[]>("/teacher/projects"),
    createProject: (data: Partial<Project>) =>
      post<Project>("/teacher/projects", data),
    updateProject: (id: string, data: Partial<Project>) =>
      put<Project>(`/teacher/projects/${id}`, data),
    deleteProject: (id: string) => del<void>(`/teacher/projects/${id}`),

    getSubmissions: () => get<Report[]>("/teacher/submissions"),
    openReport: (id: string) =>
      put<Report>(`/teacher/submissions/${id}/open`),
    runAnalysis: (id: string) =>
      post<PlagiarismAnalysis>(`/teacher/submissions/${id}/analyze`),
    runAnalysisWithUrl: (id: string, modelUrl: string) =>
      post<PlagiarismAnalysis>(`/teacher/submissions/${id}/analyze`, { model_url: modelUrl }),
    validateReport: (id: string) =>
      put<Report>(`/teacher/submissions/${id}/validate`),
    rejectReport: (id: string) =>
      put<Report>(`/teacher/submissions/${id}/reject`),

    getPromotionStats: (promotionId: string) =>
      get<PromotionStats>(`/teacher/stats/${promotionId}`),
  },

  student: {
    getModules: () => get<Module[]>("/student/modules"),
    getProjects: () => get<Project[]>("/student/projects"),
    getReports: () => get<Report[]>("/student/reports"),
    submitReport: (formData: FormData) =>
      post<Report>("/student/reports", formData),
  },

  notifications: {
    getAll: () => get<Notification[]>("/notifications"),
    markAsRead: (id: string) => put<void>(`/notifications/${id}/read`),
  },

  analyses: {
    getByReport: (reportId: string) =>
      get<PlagiarismAnalysis>(`/analyses/${reportId}`),
  },
};
