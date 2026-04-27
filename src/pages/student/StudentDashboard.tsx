import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BookOpen, FolderKanban, FileText, CheckCircle, Clock, AlertTriangle } from "lucide-react";
import { mockModules, mockProjects, mockReports } from "@/data/mockData";
import { api } from "@/services/api";
import { useApiQuery } from "@/hooks/useApiQuery";
import { Skeleton } from "@/components/ui/skeleton";

const STATUS_VARIANT: Record<string,"default"|"secondary"|"destructive"|"outline"> = {
  PENDING:"secondary", IN_REVIEW:"outline", VALIDATED:"default", REJECTED:"destructive",
};

export default function StudentDashboard() {
  const { t } = useLanguage();
  const { user } = useAuth();

  const { data: modules = [], isLoading } = useApiQuery(["student","modules"], api.student.getModules,
    mockModules.filter(m=>m.promotion_id==="p1"));
  const { data: projects = [] } = useApiQuery(["student","projects"], api.student.getProjects,
    mockProjects.filter(p=>p.promotion_id==="p1"));
  const { data: reports = [] } = useApiQuery(["student","reports"], api.student.getReports,
    mockReports.filter(r=>r.student_id==="s1"));

  const validated = reports.filter((r:any)=>r.status==="VALIDATED").length;
  const pending   = reports.filter((r:any)=>r.status==="PENDING"||r.status==="IN_REVIEW").length;

  const today = new Date(); today.setHours(0,0,0,0);

  const stats = [
    { label:t("myModules"),       value:modules.length,  icon:BookOpen,    color:"text-primary" },
    { label:t("myProjects"),      value:projects.length, icon:FolderKanban,color:"text-accent" },
    { label:t("myReports"),       value:reports.length,  icon:FileText,    color:"text-blue-400" },
    { label:t("validatedReports"),value:validated,       icon:CheckCircle, color:"text-green-500" },
    { label:t("pendingReports"),  value:pending,         icon:Clock,       color:"text-yellow-500" },
  ];

  if (isLoading) return (
    <div className="space-y-6 animate-fade-in">
      <Skeleton className="h-8 w-48"/>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[...Array(5)].map((_,i)=><Skeleton key={i} className="h-20"/>)}
      </div>
    </div>
  );

  // Get promotion info from first module's response (API returns level/field)
  const promoInfo = (modules[0] as any)?.level
    ? `${(modules[0] as any).level} ${(modules[0] as any).field}`
    : null;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">{t("dashboard")}</h1>
        <p className="text-muted-foreground text-sm">
          {t("student")} — {user?.first_name} {user?.last_name}
          {promoInfo && ` • ${promoInfo}`}
        </p>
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

      {/* Projects deadline overview */}
      <Card className="glass-card">
        <CardContent className="pt-6">
          <h3 className="font-semibold mb-4">{t("projects")} — {t("deadline")}</h3>
          {projects.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">{t("noProjects")}</p>
          ) : (
            <div className="space-y-3">
              {projects.map((p:any)=>{
                const deadline = p.deadline ? new Date(p.deadline) : null;
                if(deadline) deadline.setHours(0,0,0,0);
                const isOverdue = deadline ? deadline < today : false;
                const myReport  = reports.find((r:any)=>String(r.project_id)===String(p.id));
                return (
                  <div key={p.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <div>
                      <p className="font-medium text-sm">{p.title}</p>
                      <p className="text-xs text-muted-foreground">{p.deadline||"—"}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {myReport ? (
                        <Badge variant={STATUS_VARIANT[myReport.status]} className="text-xs">
                          {({PENDING:t("pending"),IN_REVIEW:t("inReview"),VALIDATED:t("validated"),REJECTED:t("rejected")} as any)[myReport.status]||myReport.status}
                        </Badge>
                      ) : isOverdue ? (
                        <span className="text-xs text-destructive flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3"/>{t("overdue")}
                        </span>
                      ) : (
                        <span className="text-xs text-yellow-500 flex items-center gap-1">
                          <Clock className="h-3 w-3"/>{t("notSubmitted")}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
