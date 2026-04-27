import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Eye, AlertTriangle } from "lucide-react";
import { mockReports, mockProjects } from "@/data/mockData";
import { api, type PlagiarismAnalysis } from "@/services/api";
import { useApiQuery } from "@/hooks/useApiQuery";
import { Skeleton } from "@/components/ui/skeleton";

const STATUS_VARIANT: Record<string,"default"|"secondary"|"destructive"|"outline"> = {
  PENDING:"secondary", IN_REVIEW:"outline", VALIDATED:"default", REJECTED:"destructive",
};

export default function StudentReports() {
  const { t } = useLanguage();
  const [selectedId, setSelectedId] = useState<string|null>(null);

  const { data: reports = [], isLoading } = useApiQuery(["student","reports"], api.student.getReports,
    mockReports.filter(r=>r.student_id==="s1"));

  // Fetch analysis for the selected report via real API
  const { data: selectedAnalysis } = useApiQuery(
    ["analysis", selectedId||""],
    () => api.analyses.getByReport(selectedId!),
    null as PlagiarismAnalysis|null,
    { enabled: !!selectedId }
  );

  const statusLabel = (s:string) => ({PENDING:t("pending"),IN_REVIEW:t("inReview"),VALIDATED:t("validated"),REJECTED:t("rejected")}[s]||s);
  const getScoreColor = (v:number) => v<15?"text-green-500":v<30?"text-yellow-500":"text-red-500";

  if (isLoading) return (
    <div className="space-y-6 animate-fade-in">
      <Skeleton className="h-8 w-48"/><Skeleton className="h-64"/>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold">{t("myReports")}</h1>

      <Card className="glass-card">
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("projects")}</TableHead>
                <TableHead>{t("fileType")}</TableHead>
                <TableHead>{t("wordCount")}</TableHead>
                <TableHead>{t("status")}</TableHead>
                <TableHead>{t("submissionDate")}</TableHead>
                <TableHead>{t("actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.length===0&&(
                <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">{t("noReports")}</TableCell></TableRow>
              )}
              {reports.map((r:any)=>(
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.project_title||r.project_id}</TableCell>
                  <TableCell><Badge variant="outline" className="text-xs">{r.file_type}</Badge></TableCell>
                  <TableCell className="font-mono text-sm">{Number(r.word_count).toLocaleString()}</TableCell>
                  <TableCell><Badge variant={STATUS_VARIANT[r.status]}>{statusLabel(r.status)}</Badge></TableCell>
                  <TableCell className="text-muted-foreground text-sm">{String(r.submission_date).slice(0,10)}</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={()=>setSelectedId(String(r.id))}>
                      <Eye className="h-3.5 w-3.5"/>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!selectedId} onOpenChange={()=>setSelectedId(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{t("plagiarismResults")}</DialogTitle></DialogHeader>
          {selectedAnalysis ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {[
                  {label:t("lexicalScore"),    value:selectedAnalysis.lexical_score},
                  {label:t("semanticScore"),   value:selectedAnalysis.semantic_score},
                  {label:t("structuralScore"), value:selectedAnalysis.structural_score},
                  {label:t("globalScore"),     value:selectedAnalysis.global_score},
                ].map(s=>(
                  <div key={s.label} className="p-3 rounded-lg bg-muted/50">
                    <p className="text-xs text-muted-foreground mb-1">{s.label}</p>
                    <div className="flex items-center gap-2">
                      <span className={`text-lg font-bold ${getScoreColor(s.value)}`}>{s.value}%</span>
                      <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                        <div className="h-full rounded-full bg-primary" style={{width:`${Math.min(s.value,100)}%`}}/>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">{t("modelUsed")}</p>
                <Badge variant="outline">
                  {selectedAnalysis.model_used==="MACHINE_LEARNING"?t("machineLearning"):t("deepLearning")}
                </Badge>
              </div>
              {selectedAnalysis.suspicious_segments?.length>0&&(
                <div>
                  <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3"/> {t("suspiciousSegments")}
                  </p>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {selectedAnalysis.suspicious_segments.map((seg,i)=>(
                      <div key={i} className="text-sm p-2 rounded bg-destructive/5 border border-destructive/10">{seg}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground py-6 text-center">{t("noAnalysisYet")}</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
