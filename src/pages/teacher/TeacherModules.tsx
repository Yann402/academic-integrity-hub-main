import { useLanguage } from "@/contexts/LanguageContext";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { mockModules, mockPromotions, mockProjects } from "@/data/mockData";
import { FolderKanban, User } from "lucide-react";
import { api } from "@/services/api";
import { useApiQuery } from "@/hooks/useApiQuery";
import { Skeleton } from "@/components/ui/skeleton";

export default function TeacherModules() {
  const { t } = useLanguage();

  const { data: modules = [], isLoading } = useApiQuery(["teacher","modules"], api.teacher.getModules,
    mockModules.filter(m=>m.teacher_id==="t1"));
  const { data: projects = [] } = useApiQuery(["teacher","projects"], api.teacher.getProjects, mockProjects);
  const { data: promotions = [] } = useApiQuery(["admin","promotions"], api.admin.getPromotions, mockPromotions);

  if (isLoading) return (
    <div className="space-y-6 animate-fade-in"><Skeleton className="h-8 w-48"/>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(3)].map((_,i)=><Skeleton key={i} className="h-36"/>)}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold">{t("myModules")}</h1>

      {modules.length === 0 && <p className="text-muted-foreground text-center py-8">{t("noData")}</p>}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {modules.map((m: any) => {
          const promo = promotions.find(p=>String(p.id)===String(m.promotion_id));
          const projectCount = projects.filter((p:any)=>String(p.module_id)===String(m.id)).length;
          return (
            <Card key={m.id} className="stat-card">
              <CardContent className="p-5">
                <h3 className="font-semibold mb-1">{m.name}</h3>
                <p className="text-sm text-muted-foreground mb-3">{m.description}</p>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  {promo&&<Badge variant="secondary">{promo.level} {promo.field}</Badge>}
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <FolderKanban className="h-3 w-3"/> {projectCount} {t("projects").toLowerCase()}
                  </span>
                </div>
                {/* Teacher name from API response */}
                {(m.teacher_first_name || m.teacher_last_name) && (
                  <Badge variant="outline" className="mt-2 text-xs gap-1">
                    <User className="h-3 w-3"/>{m.teacher_first_name} {m.teacher_last_name}
                  </Badge>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
