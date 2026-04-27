import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useLocation, useNavigate, Outlet } from "react-router-dom";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar,
} from "@/components/ui/sidebar";
import { NavLink } from "@/components/NavLink";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard, Users, GraduationCap, BookOpen, FolderKanban, FileText,
  Bell, Settings, LogOut, Sun, Moon, Globe, Shield, ChevronDown, Upload,
} from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { mockNotifications } from "@/data/mockData";
import { api } from "@/services/api";
import { useApiQuery } from "@/hooks/useApiQuery";
import ApiStatusBanner from "@/components/ApiStatusBanner";

const adminNavItems = [
  { title: "dashboard",     url: "/dashboard",            icon: LayoutDashboard },
  { title: "students",      url: "/dashboard/students",   icon: GraduationCap },
  { title: "teachers",      url: "/dashboard/teachers",   icon: Users },
  { title: "promotions",    url: "/dashboard/promotions", icon: BookOpen },
  { title: "modules",       url: "/dashboard/modules",    icon: FolderKanban },
  { title: "reports",       url: "/dashboard/reports",    icon: FileText },
  { title: "configuration", url: "/dashboard/config",     icon: Settings },
];

const teacherNavItems = [
  { title: "dashboard",   url: "/dashboard",              icon: LayoutDashboard },
  { title: "myModules",   url: "/dashboard/modules",      icon: FolderKanban },
  { title: "projects",    url: "/dashboard/projects",     icon: BookOpen },
  { title: "submissions", url: "/dashboard/submissions",  icon: FileText },
  { title: "statistics",  url: "/dashboard/statistics",   icon: LayoutDashboard },
];

const studentNavItems = [
  { title: "dashboard",    url: "/dashboard",          icon: LayoutDashboard },
  { title: "myModules",    url: "/dashboard/modules",  icon: FolderKanban },
  { title: "myProjects",   url: "/dashboard/projects", icon: BookOpen },
  { title: "myReports",    url: "/dashboard/reports",  icon: FileText },
  { title: "uploadReport", url: "/dashboard/upload",   icon: Upload },
];

function AppSidebar() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { state } = useSidebar();
  const collapsed = state === "collapsed";

  const navItems =
    user?.role === "ADMIN"   ? adminNavItems :
    user?.role === "TEACHER" ? teacherNavItems :
    studentNavItems;

  const roleLabel =
    user?.role === "ADMIN"   ? t("admin") :
    user?.role === "TEACHER" ? t("teacher") :
    t("student");

  return (
    <Sidebar collapsible="icon" className="sidebar-gradient border-r-0">
      <SidebarContent>
        <div className="px-4 py-5 flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-sidebar-primary/20 shrink-0">
            <Shield className="h-5 w-5 text-sidebar-primary" />
          </div>
          {!collapsed && (
            <div className="animate-slide-in">
              <h2 className="font-bold text-sidebar-accent-foreground text-sm">{t("appName")}</h2>
              <p className="text-[10px] text-sidebar-foreground/60">{roleLabel}</p>
            </div>
          )}
        </div>

        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/50 text-[10px] uppercase tracking-wider">
            {!collapsed && "Navigation"}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end={item.url === "/dashboard"}
                      className="text-sidebar-foreground/70 hover:text-sidebar-accent-foreground hover:bg-sidebar-accent/50 transition-colors"
                      activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span>{t(item.title as any)}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

function AppFooter() {
  const { t } = useLanguage();
  const currentYear = new Date().getFullYear();
  return (
    <footer className="border-t border-border/40 bg-card/30 px-6 py-3 shrink-0">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-1 text-xs text-muted-foreground">
        <span>
          © {currentYear} <span className="font-semibold text-foreground">PlagioDetect</span>
          {" "}— {t("footerRights")}
        </span>
        <div className="flex items-center gap-4">
          <span>{t("footerVersion")} 1.0.0</span>
          <span className="hidden sm:inline">·</span>
          <a href="mailto:admin@plagiodetect.com" className="hover:text-primary transition-colors">
            {t("footerContact")}
          </a>
        </div>
      </div>
    </footer>
  );
}

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const { data: notifications = [] } = useApiQuery(
    ["notifications"],
    api.notifications.getAll,
    mockNotifications.filter((n) => n.user_id === user?.id),
    { staleTime: 0, refetchInterval: 30_000 } // refresh every 30s
  );

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleLogout = () => { logout(); navigate("/"); };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <ApiStatusBanner />

          {/* Top header */}
          <header className="h-14 flex items-center justify-between border-b border-border/50 bg-card/50 backdrop-blur-sm px-4 shrink-0">
            <div className="flex items-center gap-2">
              <SidebarTrigger />
            </div>
            <div className="flex items-center gap-1">
              {/* Notifications */}
              <Button variant="ghost" size="icon" className="relative text-muted-foreground" onClick={() => navigate("/dashboard/notifications")}>
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-destructive text-destructive-foreground text-[10px] rounded-full flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </Button>

              {/* Theme toggle */}
              <Button variant="ghost" size="icon" onClick={toggleTheme} className="text-muted-foreground">
                {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </Button>

              {/* Language toggle */}
              <Button variant="ghost" size="sm" onClick={() => setLanguage(language === "en" ? "fr" : "en")} className="text-muted-foreground text-xs gap-1">
                <Globe className="h-4 w-4" />
                {language.toUpperCase()}
              </Button>

              {/* User menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground ml-1">
                    <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium text-primary">
                      {user?.first_name?.[0]}{user?.last_name?.[0]}
                    </div>
                    <span className="hidden sm:inline text-sm">{user?.first_name} {user?.last_name}</span>
                    <ChevronDown className="h-3 w-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                    <LogOut className="h-4 w-4 mr-2" /> {t("logout")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          {/* Main content */}
          <main className="flex-1 overflow-auto p-4 md:p-6">
            <Outlet />
          </main>

          {/* Footer */}
          <AppFooter />
        </div>
      </div>
    </SidebarProvider>
  );
}
