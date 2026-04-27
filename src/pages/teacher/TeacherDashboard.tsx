import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { Card, CardContent } from "@/components/ui/card";
import { FileText, FolderKanban, CheckCircle, Clock, BookOpen } from "lucide-react";
import { mockProjects, mockReports, mockModules } from "@/data/mockData";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { api } from "@/services/api";
import { useApiQuery } from "@/hooks/useApiQuery";
import { Skeleton } from "@/components/ui/skeleton";

export default function TeacherDashboard() {
  const { t } = useLanguage();
  const { user } = useAuth();

  const { data: modules = [], isLoading } = useApiQuery(["teacher","modules"], api.teacher.getModules,
    mockModules.filter(m=>m.teacher_id==="t1"));
  const { data: projects = [] } = useApiQuery(["teacher","projects"], api.teacher.getProjects,
    mockProjects);
  const { data: submissions = [] } = useApiQuery(["teacher","submissions"], api.teacher.getSubmissions,
    mockReports);

  const validated = submissions.filter((r:any)=>r.status==="VALIDATED").length;
  const pending   = submissions.filter((r:any)=>r.status==="PENDING"||r.status==="IN_REVIEW").length;

  const projectReportData = projects.map((p:any)=>({
    name: p.title.length > 18 ? p.title.slice(0,15)+"…" : p.title,
    reports: submissions.filter((r:any)=>String(r.project_id)===String(p.id)).length,
  }));

  const stats = [
    { label:t("myModules"),       value:modules.length,     icon:BookOpen,    color:"text-primary" },
    { label:t("projects"),        value:projects.length,    icon:FolderKanban,color:"text-accent" },
    { label:t("totalReports"),    value:submissions.length, icon:FileText,    color:"text-blue-400" },
    { label:t("validatedReports"),value:validated,          icon:CheckCircle, color:"text-green-500" },
    { label:t("pendingReports"),  value:pending,            icon:Clock,       color:"text-yellow-500" },
  ];

  if (isLoading) return (
    <div className="space-y-6 animate-fade-in">
      <Skeleton className="h-8 w-48"/>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[...Array(5)].map((_,i)=><Skeleton key={i} className="h-20"/>)}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">{t("dashboard")}</h1>
        <p className="text-muted-foreground text-sm">{t("teacher")} — {user?.first_name} {user?.last_name}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {stats.map(s=>(
          <Card key={s.label} className="stat-card">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`p-2 rounded-lg bg-muted ${s.color}`}><s.icon className="h-4 w-4"/></div>
              <div><p className="text-xl font-bold">{s.value}</p><p className="text-xs text-muted-foreground">{s.label}</p></div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="glass-card">
        <CardContent className="pt-6">
          <h3 className="font-semibold mb-4">{t("reportsByPromotion")}</h3>
          {projectReportData.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">{t("noData")}</p>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={projectReportData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))"/>
                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12}/>
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} allowDecimals={false}/>
                <Tooltip contentStyle={{backgroundColor:"hsl(var(--card))",border:"1px solid hsl(var(--border))",borderRadius:"8px"}}/>
                <Bar dataKey="reports" fill="hsl(var(--primary))" radius={[4,4,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
