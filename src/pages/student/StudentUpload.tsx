import { useState, useRef } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, FileText, AlertCircle, CheckCircle } from "lucide-react";
import { mockProjects } from "@/data/mockData";
import { toast } from "sonner";
import { api } from "@/services/api";
import { useApiQuery, useApiMutation } from "@/hooks/useApiQuery";

export default function StudentUpload() {
  const { t } = useLanguage();
  const [selectedProject, setSelectedProject] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: projects = [] } = useApiQuery(
    ["student", "projects"],
    api.student.getProjects,
    mockProjects.filter((p) => p.promotion_id === "p1")
  );

  const submitMutation = useApiMutation(
    (formData: FormData) => api.student.submitReport(formData),
    {
      successMessage: t("uploadReport") + " ✓",
      invalidateKeys: [["student", "reports"]],
      onSuccess: () => { setFile(null); setSelectedProject(""); },
    }
  );

  const acceptedTypes = [".txt", ".doc", ".docx", ".pdf"];

  const handleFile = (f: File) => {
    const ext = "." + f.name.split(".").pop()?.toLowerCase();
    if (!acceptedTypes.includes(ext)) {
      toast.error(t("supportedFormats"));
      return;
    }
    setFile(f);
  };

  const handleSubmit = () => {
    if (!file || !selectedProject) return;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("project_id", selectedProject);

    submitMutation.mutate(formData);
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <h1 className="text-2xl font-bold">{t("uploadReport")}</h1>

      <Card className="glass-card">
        <CardContent className="pt-6 space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium">{t("projects")}</label>
            <Select value={selectedProject} onValueChange={setSelectedProject}>
              <SelectTrigger><SelectValue placeholder={t("projects")} /></SelectTrigger>
              <SelectContent>
                {projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
              dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
            }`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); }}
            onClick={() => fileRef.current?.click()}
          >
            <input
              ref={fileRef}
              type="file"
              className="hidden"
              accept=".txt,.doc,.docx,.pdf"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
            {file ? (
              <div className="flex items-center justify-center gap-3">
                <FileText className="h-8 w-8 text-primary" />
                <div className="text-left">
                  <p className="font-medium">{file.name}</p>
                  <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
                <CheckCircle className="h-5 w-5 text-success" />
              </div>
            ) : (
              <>
                <Upload className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm font-medium">{t("selectFile")}</p>
                <p className="text-xs text-muted-foreground mt-1">{t("supportedFormats")}</p>
              </>
            )}
          </div>

          <div className="flex items-start gap-2 p-3 rounded-lg bg-info/5 border border-info/10">
            <AlertCircle className="h-4 w-4 text-info shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground">
              {t("minimumWords")}: <strong>150</strong>. {t("wordCountError")}.
            </p>
          </div>

          <Button className="w-full" disabled={!file || !selectedProject || submitMutation.isPending} onClick={handleSubmit}>
            <Upload className="h-4 w-4 mr-2" /> {submitMutation.isPending ? t("loading") : t("submit")}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
