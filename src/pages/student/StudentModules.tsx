import { useLanguage } from "@/contexts/LanguageContext";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { mockModules } from "@/data/mockData";
import { User } from "lucide-react";
import { api } from "@/services/api";
import { useApiQuery } from "@/hooks/useApiQuery";
import { Skeleton } from "@/components/ui/skeleton";

export default function StudentModules() {
  const { t } = useLanguage();

  const { data: modules = [], isLoading } = useApiQuery(["student","modules"], api.student.getModules,
    mockModules.filter(m=>m.promotion_id==="p1"));

  if (isLoading) return (
    <div className="space-y-6 animate-fade-in"><Skeleton className="h-8 w-48"/>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(3)].map((_,i)=><Skeleton key={i} className="h-32"/>)}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold">{t("myModules")}</h1>
      {modules.length===0&&<p className="text-muted-foreground text-center py-8">{t("noData")}</p>}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {modules.map((m:any)=>(
          <Card key={m.id} className="stat-card">
            <CardContent className="p-5">
              <h3 className="font-semibold mb-1">{m.name}</h3>
              <p className="text-sm text-muted-foreground mb-3">{m.description}</p>
              {/* API returns teacher_first_name / teacher_last_name in the JOIN */}
              {(m.teacher_first_name||m.teacher_last_name) && (
                <Badge variant="outline" className="text-xs gap-1">
                  <User className="h-3 w-3"/>{m.teacher_first_name} {m.teacher_last_name}
                </Badge>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
