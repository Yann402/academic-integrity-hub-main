import { useLanguage } from "@/contexts/LanguageContext";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/services/api";
import { useApiQuery } from "@/hooks/useApiQuery";

// Fallback combiné depuis mockData
import { mockReports, mockStudents, mockProjects } from "@/data/mockData";

const mockFallback = mockReports.map(r => ({
  ...r,
  first_name: mockStudents.find(s=>s.id===r.student_id)?.first_name || "",
  last_name:  mockStudents.find(s=>s.id===r.student_id)?.last_name  || "",
  project_title: mockProjects.find(p=>p.id===r.project_id)?.title   || "",
  global_score: null as number|null,
}));

type ReportRow = typeof mockFallback[0];

const STATUS_VARIANT: Record<string,"default"|"secondary"|"destructive"|"outline"> = {
  PENDING:"secondary", IN_REVIEW:"outline", VALIDATED:"default", REJECTED:"destructive",
};

export default function AdminReports() {
  const { t } = useLanguage();

  // L'admin voit toutes les soumissions via /admin/stats — mais on ajoute un endpoint dédié
  // Fallback: on recompose à partir des données mock
  const { data: reports = mockFallback, isLoading } = useApiQuery(
    ["admin","reports"],
    () => api.admin.getAllReports(),
    mockFallback
  );

  const statusLabel = (s: string) => ({
    PENDING: t("pending"), IN_REVIEW: t("inReview"),
    VALIDATED: t("validated"), REJECTED: t("rejected"),
  }[s] || s);

  if (isLoading) return <div className="space-y-6"><Skeleton className="h-8 w-48"/><Skeleton className="h-96"/></div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">{t("reports")}</h1>
        <p className="text-sm text-muted-foreground">{reports.length} {t("reports").toLowerCase()}</p>
      </div>
      <Card className="glass-card">
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("student")}</TableHead>
                <TableHead>{t("projects")}</TableHead>
                <TableHead>{t("wordCount")}</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>{t("status")}</TableHead>
                <TableHead>{t("submissionDate")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.length===0&&<TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">—</TableCell></TableRow>}
              {reports.map((r: any)=>(
                <TableRow key={r.id}>
                  <TableCell>{r.first_name} {r.last_name}</TableCell>
                  <TableCell>{r.project_title}</TableCell>
                  <TableCell className="font-mono text-sm">{Number(r.word_count).toLocaleString()}</TableCell>
                  <TableCell className="font-mono text-sm">{r.global_score!=null?`${r.global_score}%`:"—"}</TableCell>
                  <TableCell><Badge variant={STATUS_VARIANT[r.status]}>{statusLabel(r.status)}</Badge></TableCell>
                  <TableCell className="text-muted-foreground">{String(r.submission_date).slice(0,10)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
