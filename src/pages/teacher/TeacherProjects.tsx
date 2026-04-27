import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Calendar, FileText, AlertTriangle, Trash2, Pencil } from "lucide-react";
import { mockProjects, mockModules, mockReports } from "@/data/mockData";
import { api, type Project } from "@/services/api";
import { useApiQuery, useApiMutation } from "@/hooks/useApiQuery";
import { Skeleton } from "@/components/ui/skeleton";

const EMPTY = { title:"", description:"", module_id:"", promotion_id:"", deadline:"" };

export default function TeacherProjects() {
  const { t } = useLanguage();
  const [createOpen, setCreateOpen]   = useState(false);
  const [editOpen,   setEditOpen]     = useState(false);
  const [editTarget, setEditTarget]   = useState<Project | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [form, setForm] = useState({ ...EMPTY });

  const { data: modules = [] } = useApiQuery(["teacher","modules"], api.teacher.getModules,
    mockModules.filter(m => m.teacher_id === "t1"));

  const { data: projects = [], isLoading } = useApiQuery(["teacher","projects"], api.teacher.getProjects,
    mockProjects.filter(p => mockModules.filter(m => m.teacher_id==="t1").map(m=>m.id).includes(p.module_id)));

  const { data: submissions = [] } = useApiQuery(["teacher","submissions"], api.teacher.getSubmissions, mockReports);

  const createMutation = useApiMutation((data: typeof form) => api.teacher.createProject(data), {
    invalidateKeys:[["teacher","projects"]], successMessage: t("projectCreated"),
    onSuccess: () => { setCreateOpen(false); setForm({...EMPTY}); },
  });

  const updateMutation = useApiMutation(
    (data: Partial<Project>&{id:string}) => api.teacher.updateProject(data.id, data),
    {
      invalidateKeys:[["teacher","projects"]], successMessage: t("save") + " ✓",
      onSuccess: () => { setEditOpen(false); setEditTarget(null); },
    }
  );

  const deleteMutation = useApiMutation((id: string) => api.teacher.deleteProject(id), {
    invalidateKeys:[["teacher","projects"]], successMessage: t("projectDeleted"),
    onSuccess: () => setDeleteTarget(null),
  });

  const handleModuleChange = (mid: string) => {
    const mod = modules.find(m => String(m.id) === mid) as any;
    setForm(f => ({ ...f, module_id: mid, promotion_id: mod?.promotion_id ? String(mod.promotion_id) : "" }));
  };

  const openEdit = (p: Project) => {
    setEditTarget(p);
    setForm({ title:p.title, description:p.description||"", module_id:String(p.module_id), promotion_id:String(p.promotion_id), deadline:p.deadline||"" });
    setEditOpen(true);
  };

  const today = new Date(); today.setHours(0,0,0,0);

  if (isLoading) return (
    <div className="space-y-6 animate-fade-in"><Skeleton className="h-8 w-48"/>
      <div className="grid md:grid-cols-2 gap-4">{[...Array(4)].map((_,i) => <Skeleton key={i} className="h-36"/>)}</div>
    </div>
  );

  // Inline form fields (no nested component to avoid focus loss)
  const projectFormFields = (
    <div className="space-y-4 pt-2">
      <div className="space-y-1.5">
        <Label>{t("projectTitle")}</Label>
        <Input value={form.title} onChange={e => setForm(f => ({...f, title: e.target.value}))}/>
      </div>
      <div className="space-y-1.5">
        <Label>{t("description")}</Label>
        <Textarea value={form.description} onChange={e => setForm(f => ({...f, description: e.target.value}))} rows={2}/>
      </div>
      <div className="space-y-1.5">
        <Label>Module</Label>
        <Select value={form.module_id} onValueChange={handleModuleChange}>
          <SelectTrigger><SelectValue placeholder="Choisir un module"/></SelectTrigger>
          <SelectContent>{modules.map(m => <SelectItem key={m.id} value={String(m.id)}>{m.name}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label>{t("deadline")}</Label>
        <Input type="date" value={form.deadline} onChange={e => setForm(f => ({...f, deadline: e.target.value}))}/>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("projects")}</h1>
        <Button size="sm" className="gap-1" onClick={() => { setForm({...EMPTY}); setCreateOpen(true); }}>
          <Plus className="h-4 w-4"/> {t("createProject")}
        </Button>
      </div>

      {/* Create */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("createProject")}</DialogTitle></DialogHeader>
          {projectFormFields}
          <Button className="w-full mt-2" disabled={createMutation.isPending} onClick={() => createMutation.mutate(form)}>
            {createMutation.isPending ? "..." : t("createProject")}
          </Button>
        </DialogContent>
      </Dialog>

      {/* Edit */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("edit")} — {t("projects")}</DialogTitle></DialogHeader>
          {projectFormFields}
          <Button className="w-full mt-2" disabled={updateMutation.isPending}
            onClick={() => editTarget && updateMutation.mutate({id:String(editTarget.id),...form})}>
            {updateMutation.isPending ? "..." : t("save")}
          </Button>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("deleteProject")}</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">{t("confirmDeleteProject")}</p>
          <p className="text-sm font-medium mt-1">«{deleteTarget?.title}»</p>
          <DialogFooter className="mt-4 gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>{t("cancel")}</Button>
            <Button variant="destructive" disabled={deleteMutation.isPending}
              onClick={() => deleteTarget && deleteMutation.mutate(String(deleteTarget.id))}>
              {deleteMutation.isPending ? "..." : t("delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {projects.length === 0 && <p className="text-muted-foreground text-center py-12">{t("noProjects")}</p>}

      <div className="grid md:grid-cols-2 gap-4">
        {projects.map(p => {
          const module = modules.find(m => String(m.id) === String(p.module_id));
          const reportCount = submissions.filter(r => String(r.project_id) === String(p.id)).length;
          const deadline = p.deadline ? new Date(p.deadline) : null;
          if (deadline) deadline.setHours(0,0,0,0);
          const isOverdue = deadline ? deadline < today : false;
          const canModify = reportCount === 0; // can edit/delete only if no reports
          return (
            <Card key={p.id} className="stat-card">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold flex-1 mr-2">{p.title}</h3>
                  <div className="flex items-center gap-1 shrink-0">
                    {isOverdue && (
                      <Badge variant="destructive" className="text-xs gap-1">
                        <AlertTriangle className="h-3 w-3"/>{t("overdue")}
                      </Badge>
                    )}
                    {canModify && (
                      <>
                        <Button variant="ghost" size="icon" className="h-7 w-7"
                          title={t("edit")} onClick={() => openEdit(p)}>
                          <Pencil className="h-3 w-3"/>
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive"
                          title={t("deleteProject")} onClick={() => setDeleteTarget(p)}>
                          <Trash2 className="h-3 w-3"/>
                        </Button>
                      </>
                    )}
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mb-3">{p.description}</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Calendar className="h-3 w-3"/> {p.deadline || "—"}</span>
                  <span className="flex items-center gap-1"><FileText className="h-3 w-3"/> {reportCount} {t("reports").toLowerCase()}</span>
                </div>
                {module && <Badge variant="secondary" className="mt-2 text-xs">{module.name}</Badge>}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
