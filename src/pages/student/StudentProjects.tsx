import { useLanguage } from "@/contexts/LanguageContext";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, FileText, AlertTriangle, Clock } from "lucide-react";
import { mockProjects, mockModules, mockReports } from "@/data/mockData";
import { api } from "@/services/api";
import { useApiQuery } from "@/hooks/useApiQuery";
import { Skeleton } from "@/components/ui/skeleton";

const STATUS_VARIANT: Record<string,"default"|"secondary"|"destructive"|"outline"> = {
  PENDING:"secondary", IN_REVIEW:"outline", VALIDATED:"default", REJECTED:"destructive",
};

export default function StudentProjects() {
  const { t } = useLanguage();

  const { data: projects = [], isLoading } = useApiQuery(["student","projects"], api.student.getProjects,
    mockProjects.filter(p=>p.promotion_id==="p1"));
  const { data: reports = [] }   = useApiQuery(["student","reports"],  api.student.getReports,
    mockReports.filter(r=>r.student_id==="s1"));
  const { data: modules = [] }   = useApiQuery(["student","modules"],  api.student.getModules,
    mockModules.filter(m=>m.promotion_id==="p1"));

  const today = new Date(); today.setHours(0,0,0,0);

  const statusLabel = (s:string) => ({PENDING:t("pending"),IN_REVIEW:t("inReview"),VALIDATED:t("validated"),REJECTED:t("rejected")}[s]||s);

  if (isLoading) return (
    <div className="space-y-6 animate-fade-in"><Skeleton className="h-8 w-48"/>
      <div className="grid md:grid-cols-2 gap-4">{[...Array(2)].map((_,i)=><Skeleton key={i} className="h-36"/>)}</div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold">{t("myProjects")}</h1>

      {projects.length===0 && <p className="text-muted-foreground text-center py-8">{t("noProjects")}</p>}

      <div className="grid md:grid-cols-2 gap-4">
        {projects.map((p:any)=>{
          const mod      = modules.find((m:any)=>String(m.id)===String(p.module_id));
          const myReport = reports.find((r:any)=>String(r.project_id)===String(p.id));
          const deadline = p.deadline ? new Date(p.deadline) : null;
          if(deadline) deadline.setHours(0,0,0,0);
          const isOverdue = deadline ? deadline < today : false;
          return (
            <Card key={p.id} className="stat-card">
              <CardContent className="p-5">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold flex-1 mr-2">{p.title}</h3>
                  {isOverdue&&!myReport&&(
                    <Badge variant="destructive" className="text-xs gap-1 shrink-0">
                      <AlertTriangle className="h-3 w-3"/>{t("overdue")}
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mb-3">{p.description}</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Calendar className="h-3 w-3"/> {p.deadline||"—"}</span>
                  {myReport ? (
                    <Badge variant={STATUS_VARIANT[myReport.status]} className="text-xs">
                      {statusLabel(myReport.status)}
                    </Badge>
                  ) : (
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3"/>{t("notSubmitted")}</span>
                  )}
                </div>
                {mod&&<Badge variant="outline" className="mt-2 text-xs">{mod.name||(mod as any).module_name}</Badge>}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
