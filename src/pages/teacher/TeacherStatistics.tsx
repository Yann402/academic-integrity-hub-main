import { useState, useEffect, useRef } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { mockPromotions, mockReports, mockProjects, mockAnalyses, mockModules } from "@/data/mockData";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { FileBarChart } from "lucide-react";
import { api } from "@/services/api";
import { useApiQuery } from "@/hooks/useApiQuery";
import { Skeleton } from "@/components/ui/skeleton";

function computeFallback(promoId: string, t:(k:any)=>string) {
  const promoProjects = mockProjects.filter(p => p.promotion_id === promoId);
  const pids = promoProjects.map(p => p.id);
  const reports  = mockReports.filter(r => pids.includes(r.project_id));
  const analyses = mockAnalyses.filter(a => reports.some(r => r.id === a.report_id));
  const avg = analyses.length ? Math.round(analyses.reduce((s,a)=>s+a.global_score,0)/analyses.length) : 0;
  const validated = reports.filter(r=>r.status==="VALIDATED").length;
  const rejected  = reports.filter(r=>r.status==="REJECTED").length;
  const pending   = reports.length-validated-rejected;
  return {
    averageScore:avg, totalSubmissions:reports.length, validated, rejected, pending,
    pieData:[
      {name:t("validated"),value:validated,fill:"hsl(142,60%,40%)"},
      {name:t("rejected"), value:rejected, fill:"hsl(0,72%,51%)"},
      {name:t("pending"),  value:pending,  fill:"hsl(38,92%,50%)"},
    ],
    typeData:[
      {name:t("lexicalScore"),   avg:analyses.length?Math.round(analyses.reduce((s,a)=>s+a.lexical_score,0)/analyses.length):0},
      {name:t("semanticScore"),  avg:analyses.length?Math.round(analyses.reduce((s,a)=>s+a.semantic_score,0)/analyses.length):0},
      {name:t("structuralScore"),avg:analyses.length?Math.round(analyses.reduce((s,a)=>s+a.structural_score,0)/analyses.length):0},
    ],
  };
}

export default function TeacherStatistics() {
  const { t } = useLanguage();

  const { data: teacherModules = [] } = useApiQuery(
    ["teacher","modules"], api.teacher.getModules,
    mockModules.filter(m => m.teacher_id === "t1")
  );

  const { data: allPromotions = [] } = useApiQuery(
    ["admin","promotions"], api.admin.getPromotions, mockPromotions
  );

  // Filter promotions linked to this teacher's modules
  const teacherPromoIds = [...new Set(teacherModules.map((m:any) => String(m.promotion_id)))];
  const promotions = allPromotions.filter(p => teacherPromoIds.includes(String(p.id)));

  const [selectedPromo, setSelectedPromo] = useState<string>("");
  // ⚠️ FIX: use ref to track if we already initialized — avoids dep on selectedPromo which caused infinite loop
  const initialized = useRef(false);

  useEffect(() => {
    if (promotions.length > 0 && !initialized.current) {
      initialized.current = true;
      setSelectedPromo(String(promotions[0].id));
    }
  }, [promotions]); // promotions only — NOT selectedPromo

  const fallback = selectedPromo
    ? computeFallback(selectedPromo, t)
    : computeFallback(mockPromotions[0]?.id || "p1", t);

  const { data: stats = fallback, isLoading } = useApiQuery(
    ["teacher","stats",selectedPromo],
    () => api.teacher.getPromotionStats(selectedPromo),
    fallback,
    { enabled: !!selectedPromo }
  );

  if (!selectedPromo || isLoading) return (
    <div className="space-y-6 animate-fade-in">
      <Skeleton className="h-8 w-48"/>
      <div className="grid grid-cols-3 gap-4">{[...Array(3)].map((_,i)=><Skeleton key={i} className="h-24"/>)}</div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FileBarChart className="h-6 w-6"/> {t("promotionReport")}
        </h1>
        {promotions.length > 0 ? (
          <Select value={selectedPromo} onValueChange={setSelectedPromo}>
            <SelectTrigger className="w-[260px]"><SelectValue/></SelectTrigger>
            <SelectContent>
              {promotions.map(p=>(
                <SelectItem key={p.id} value={String(p.id)}>{p.level} {p.field} — {p.academic_year}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <p className="text-sm text-muted-foreground">{t("noData")}</p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card className="stat-card"><CardContent className="p-4 text-center">
          <p className="text-3xl font-bold text-primary">{stats.averageScore}%</p>
          <p className="text-xs text-muted-foreground">{t("averagePlagiarism")}</p>
        </CardContent></Card>
        <Card className="stat-card"><CardContent className="p-4 text-center">
          <p className="text-3xl font-bold">{stats.totalSubmissions}</p>
          <p className="text-xs text-muted-foreground">{t("totalSubmissions")}</p>
        </CardContent></Card>
        <Card className="stat-card"><CardContent className="p-4 text-center">
          <p className="text-3xl font-bold text-green-500">{stats.validated}</p>
          <p className="text-xs text-muted-foreground">{t("validatedReports")}</p>
        </CardContent></Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-base">{t("validatedVsRejected")}</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={stats.pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={85} paddingAngle={4} dataKey="value"
                  label={({name,value})=>value>0?`${name}: ${value}`:""}>
                  {stats.pieData.map((e,i)=><Cell key={i} fill={e.fill}/>)}
                </Pie>
                <Tooltip/>
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardHeader className="pb-2"><CardTitle className="text-base">{t("plagiarismTypeDistribution")}</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={stats.typeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))"/>
                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={11}/>
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={v=>`${v}%`}/>
                <Tooltip formatter={(v:number)=>[`${v}%`,"Score moyen"]} contentStyle={{backgroundColor:"hsl(var(--card))",border:"1px solid hsl(var(--border))",borderRadius:"8px"}}/>
                <Bar dataKey="avg" fill="hsl(var(--accent))" radius={[4,4,0,0]} name="Score moyen"/>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
