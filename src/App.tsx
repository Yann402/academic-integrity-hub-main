import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { useEffect } from "react";
import Login from "./pages/Login";
import DashboardLayout from "./layouts/DashboardLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminStudents from "./pages/admin/AdminStudents";
import AdminTeachers from "./pages/admin/AdminTeachers";
import AdminPromotions from "./pages/admin/AdminPromotions";
import AdminModules from "./pages/admin/AdminModules";
import AdminReports from "./pages/admin/AdminReports";
import AdminConfig from "./pages/admin/AdminConfig";
import TeacherDashboard from "./pages/teacher/TeacherDashboard";
import TeacherModules from "./pages/teacher/TeacherModules";
import TeacherProjects from "./pages/teacher/TeacherProjects";
import TeacherSubmissions from "./pages/teacher/TeacherSubmissions";
import TeacherStatistics from "./pages/teacher/TeacherStatistics";
import StudentDashboard from "./pages/student/StudentDashboard";
import StudentModules from "./pages/student/StudentModules";
import StudentProjects from "./pages/student/StudentProjects";
import StudentReports from "./pages/student/StudentReports";
import StudentUpload from "./pages/student/StudentUpload";
import NotificationsPage from "./pages/NotificationsPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    }
  }
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <>{children}</> : <Navigate to="/" replace />;
}

function DashboardIndex() {
  const { user } = useAuth();
  if (user?.role === "ADMIN") return <AdminDashboard />;
  if (user?.role === "TEACHER") return <TeacherDashboard />;
  return <StudentDashboard />;
}

function DashboardModules() {
  const { user } = useAuth();
  if (user?.role === "ADMIN") return <AdminModules />;
  if (user?.role === "TEACHER") return <TeacherModules />;
  return <StudentModules />;
}

function DashboardProjects() {
  const { user } = useAuth();
  if (user?.role === "TEACHER") return <TeacherProjects />;
  return <StudentProjects />;
}

function DashboardReports() {
  const { user } = useAuth();
  if (user?.role === "ADMIN") return <AdminReports />;
  return <StudentReports />;
}

// Wires queryClient.clear to AuthContext so logout clears all cached data
function QueryCacheWirer() {
  const { registerCacheClear } = useAuth();
  const qc = useQueryClient();
  useEffect(() => {
    registerCacheClear(() => qc.clear());
  }, [registerCacheClear, qc]);
  return null;
}

function AppRoutes() {
  const { isAuthenticated } = useAuth();
  return (
    <Routes>
      <Route path="/" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
        <Route index element={<DashboardIndex />} />
        <Route path="students"    element={<AdminStudents />} />
        <Route path="teachers"    element={<AdminTeachers />} />
        <Route path="promotions"  element={<AdminPromotions />} />
        <Route path="modules"     element={<DashboardModules />} />
        <Route path="reports"     element={<DashboardReports />} />
        <Route path="config"      element={<AdminConfig />} />
        <Route path="projects"    element={<DashboardProjects />} />
        <Route path="submissions" element={<TeacherSubmissions />} />
        <Route path="statistics"  element={<TeacherStatistics />} />
        <Route path="upload"      element={<StudentUpload />} />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <ThemeProvider>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <QueryCacheWirer />
              <AppRoutes />
            </BrowserRouter>
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </LanguageProvider>
  </QueryClientProvider>
);

export default App;
