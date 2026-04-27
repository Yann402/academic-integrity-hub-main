import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Eye, Play, CheckCircle, XCircle, AlertTriangle, Loader2, Link } from "lucide-react";
import { mockReports } from "@/data/mockData";
import { api, type PlagiarismAnalysis, type SystemConfig } from "@/services/api";
import { useApiQuery, useApiMutation } from "@/hooks/useApiQuery";
import { Skeleton } from "@/components/ui/skeleton";

const STATUS_VARIANT: Record<string,"default"|"secondary"|"destructive"|"outline"> = {
  PENDING:"secondary", IN_REVIEW:"outline", VALIDATED:"default", REJECTED:"destructive",
};

const SCORE_COLOR = (v: number) =>
  v < 25 ? "text-green-500" : v < 50 ? "text-yellow-500" : "text-red-500";

export default function TeacherSubmissions() {
  const { t } = useLanguage();
  const [selectedReportId, setSelectedReportId]   = useState<string|null>(null);
  const [liveAnalyses, setLiveAnalyses]           = useState<Record<string,PlagiarismAnalysis>>({});
  const [modelUrlInput, setModelUrlInput]         = useState("");
  const [showUrlDialog, setShowUrlDialog]         = useState(false);
  const [pendingAnalysisId, setPendingAnalysisId] = useState<string|null>(null);

  const { data: submissions = [], isLoading } = useApiQuery(
    ["teacher","submissions"], api.teacher.getSubmissions, mockReports
  );

  // Load saved model URL from config (if admin already set one)
  const { data: sysConfig } = useApiQuery(
    ["admin","config"], api.admin.getSystemConfig, null as SystemConfig|null
  );

  const statusLabel = (s:string) => ({
    PENDING:t("pending"), IN_REVIEW:t("inReview"),
    VALIDATED:t("validated"), REJECTED:t("rejected"),
  }[s] || s);

  const openMutation = useApiMutation(
    (id:string) => api.teacher.openReport(id),
    { invalidateKeys:[["teacher","submissions"]] }
  );

  // ── Analyze: sends model_url in the body so backend uses it ────
  const analyzeMutation = useApiMutation(
    ({ reportId, modelUrl }: { reportId: string; modelUrl: string }) =>
      api.teacher.runAnalysisWithUrl(reportId, modelUrl),
    {
      invalidateKeys:[["teacher","submissions"]],
      successMessage: t("runAnalysis") + " ✓",
      onSuccess: (data) => {
        if (data && (data as PlagiarismAnalysis).report_id) {
          const a = data as PlagiarismAnalysis;
          setLiveAnalyses(prev => ({...prev, [a.report_id]: a}));
        }
      },
    }
  );

  const validateMutation = useApiMutation(
    (id:string) => api.teacher.validateReport(id),
    { invalidateKeys:[["teacher","submissions"]], successMessage: t("validated") + " ✓" }
  );

  const rejectMutation = useApiMutation(
    (id:string) => api.teacher.rejectReport(id),
    { invalidateKeys:[["teacher","submissions"]], successMessage: t("rejected") + " ✓" }
  );

  const { data: fetchedAnalysis } = useApiQuery(
    ["analysis", selectedReportId||""],
    () => api.analyses.getByReport(selectedReportId!),
    null as PlagiarismAnalysis|null,
    { enabled: !!selectedReportId }
  );

  const selectedAnalysis = selectedReportId
    ? (liveAnalyses[selectedReportId] || fetchedAnalysis)
    : null;

  const selectedReport = submissions.find(r => String(r.id) === String(selectedReportId));

  const handleOpen = (id:string) => {
    openMutation.mutate(id);
    setSelectedReportId(id);
  };

  // Click "Analyser" — always ask for URL (it changes each Colab session)
  // Pre-fill with saved URL if available
  const handleAnalyzeClick = (reportId:string) => {
    setPendingAnalysisId(reportId);
    setModelUrlInput(sysConfig?.model_api_url || "");
    setShowUrlDialog(true);
  };

  const handleLaunchAnalysis = () => {
    if (!modelUrlInput.trim() || !pendingAnalysisId) return;
    setShowUrlDialog(false);
    // Send the URL in the request body — backend saves it and uses it
    analyzeMutation.mutate({ reportId: pendingAnalysisId, modelUrl: modelUrlInput.trim() });
    setPendingAnalysisId(null);
  };

  if (isLoading) return (
    <div className="space-y-6 animate-fade-in">
      <Skeleton className="h-8 w-48"/><Skeleton className="h-96"/>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold">{t("submissions")}</h1>

      {/* ── URL Dialog ─────────────────────────────────────────── */}
      <Dialog open={showUrlDialog} onOpenChange={setShowUrlDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Link className="h-5 w-5 text-primary"/> Lancer l'analyse de plagiat
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground space-y-1">
              <p>1. Lance le notebook sur Google Colab</p>
              <p>2. Copie l'URL générée (ex: <code>https://xxxx.loca.lt</code>)</p>
              <p>3. <strong>Ouvre cette URL dans ton navigateur</strong> une première fois</p>
              <p>4. Colle-la ci-dessous et clique "Lancer"</p>
            </div>
            <div className="space-y-1.5">
              <Label>URL du modèle (localtunnel)</Label>
              <Input
                autoFocus
                value={modelUrlInput}
                onChange={e => setModelUrlInput(e.target.value)}
                placeholder="https://xxxx.loca.lt"
                className="font-mono text-sm"
                onKeyDown={e => e.key === 'Enter' && handleLaunchAnalysis()}
              />
              {sysConfig?.model_api_url && (
                <p className="text-xs text-muted-foreground">
                  Dernière URL utilisée pré-remplie. Remplacez si le Colab a été relancé.
                </p>
              )}
            </div>
            <Button
              className="w-full"
              disabled={!modelUrlInput.trim() || analyzeMutation.isPending}
              onClick={handleLaunchAnalysis}
            >
              {analyzeMutation.isPending
                ? <><Loader2 className="h-4 w-4 animate-spin mr-2"/>Analyse en cours (peut prendre 1-2 min)...</>
                : <><Play className="h-4 w-4 mr-2"/>Lancer l'analyse</>}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Table ──────────────────────────────────────────────── */}
      <Card className="glass-card">
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("student")}</TableHead>
                <TableHead>{t("projects")}</TableHead>
                <TableHead>{t("wordCount")}</TableHead>
                <TableHead>{t("fileType")}</TableHead>
                <TableHead>Score global</TableHead>
                <TableHead>{t("status")}</TableHead>
                <TableHead>{t("date")}</TableHead>
                <TableHead>{t("actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {submissions.length === 0 && (
                <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">{t("noData")}</TableCell></TableRow>
              )}
              {submissions.map((r:any) => {
                const hasAnalysis = !!(liveAnalyses[r.id] || r.global_score != null);
                const canDecide   = hasAnalysis && r.status !== "VALIDATED" && r.status !== "REJECTED";
                const globalScore = liveAnalyses[r.id]?.global_score ?? r.global_score;
                const isAnalyzing = analyzeMutation.isPending && pendingAnalysisId === String(r.id);
                return (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.first_name} {r.last_name}</TableCell>
                    <TableCell className="max-w-[130px] truncate text-sm">{r.project_title || r.project_id}</TableCell>
                    <TableCell className="font-mono text-sm">{Number(r.word_count).toLocaleString()}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{r.file_type}</Badge></TableCell>
                    <TableCell>
                      {globalScore != null
                        ? <span className={`font-mono font-bold text-sm ${SCORE_COLOR(globalScore)}`}>{globalScore}%</span>
                        : <span className="text-muted-foreground text-xs">—</span>}
                    </TableCell>
                    <TableCell><Badge variant={STATUS_VARIANT[r.status]}>{statusLabel(r.status)}</Badge></TableCell>
                    <TableCell className="text-muted-foreground text-sm">{String(r.submission_date).slice(0,10)}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" title={t("view")}
                          onClick={() => handleOpen(String(r.id))}>
                          <Eye className="h-3.5 w-3.5"/>
                        </Button>
                        {!hasAnalysis && r.status !== "VALIDATED" && r.status !== "REJECTED" && (
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-primary"
                            title={t("runAnalysis")} disabled={isAnalyzing}
                            onClick={() => handleAnalyzeClick(String(r.id))}>
                            {isAnalyzing
                              ? <Loader2 className="h-3.5 w-3.5 animate-spin"/>
                              : <Play className="h-3.5 w-3.5"/>}
                          </Button>
                        )}
                        {canDecide && (
                          <>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-green-500"
                              title={t("validateReport")} onClick={() => validateMutation.mutate(String(r.id))}>
                              <CheckCircle className="h-3.5 w-3.5"/>
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"
                              title={t("rejectReport")} onClick={() => rejectMutation.mutate(String(r.id))}>
                              <XCircle className="h-3.5 w-3.5"/>
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* ── Analysis Dialog ─────────────────────────────────────── */}
      <Dialog open={!!selectedReportId} onOpenChange={() => setSelectedReportId(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("plagiarismResults")}</DialogTitle>
            {selectedReport && (
              <p className="text-sm text-muted-foreground">
                {(selectedReport as any).first_name} {(selectedReport as any).last_name}
                {" — "}{(selectedReport as any).project_title}
              </p>
            )}
          </DialogHeader>
          {selectedAnalysis ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label:t("lexicalScore"),    value:selectedAnalysis.lexical_score },
                  { label:t("semanticScore"),   value:selectedAnalysis.semantic_score },
                  { label:t("structuralScore"), value:selectedAnalysis.structural_score },
                  { label:t("globalScore"),     value:selectedAnalysis.global_score },
                ].map(s => (
                  <div key={s.label} className="p-3 rounded-lg bg-muted/50">
                    <p className="text-xs text-muted-foreground mb-1">{s.label}</p>
                    <div className="flex items-center gap-2">
                      <span className={`text-lg font-bold ${SCORE_COLOR(s.value)}`}>{s.value}%</span>
                      <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                        <div className={`h-full rounded-full transition-all ${s.value<25?"bg-green-500":s.value<50?"bg-yellow-500":"bg-red-500"}`}
                          style={{width:`${Math.min(s.value,100)}%`}}/>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <p className="text-xs text-muted-foreground mb-1">{t("modelUsed")}</p>
                <Badge variant="outline">{t("machineLearning")} — DistilBERT + SBERT</Badge>
              </div>

              {selectedAnalysis.suspicious_segments?.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3 text-yellow-500"/> {t("suspiciousSegments")}
                  </p>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {selectedAnalysis.suspicious_segments.map((seg, i) => (
                      <div key={i} className="text-sm p-2 rounded bg-destructive/5 border border-destructive/10">{seg}</div>
                    ))}
                  </div>
                </div>
              )}

              {/* Boutons de décision dans le dialog */}
              {selectedReport && (selectedReport as any).status !== "VALIDATED" && (selectedReport as any).status !== "REJECTED" && (
                <div className="flex gap-2 pt-2 border-t">
                  <Button className="flex-1 bg-green-600 hover:bg-green-700" size="sm"
                    onClick={() => { validateMutation.mutate(String(selectedReport.id)); setSelectedReportId(null); }}>
                    <CheckCircle className="h-4 w-4 mr-2"/>{t("validateReport")}
                  </Button>
                  <Button variant="destructive" className="flex-1" size="sm"
                    onClick={() => { rejectMutation.mutate(String(selectedReport.id)); setSelectedReportId(null); }}>
                    <XCircle className="h-4 w-4 mr-2"/>{t("rejectReport")}
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="py-6 text-center space-y-3">
              <p className="text-sm text-muted-foreground">{t("noAnalysisYet")}</p>
              <Button size="sm" onClick={() => { setSelectedReportId(null); selectedReportId && handleAnalyzeClick(selectedReportId); }}>
                <Play className="h-4 w-4 mr-2"/>{t("runAnalysis")}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
