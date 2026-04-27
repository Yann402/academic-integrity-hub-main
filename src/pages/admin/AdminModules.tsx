import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Trash2, User, BookOpen } from "lucide-react";
import { mockModules, mockTeachers, mockPromotions } from "@/data/mockData";
import { api, type Module } from "@/services/api";
import { useApiQuery, useApiMutation } from "@/hooks/useApiQuery";
import { Skeleton } from "@/components/ui/skeleton";

const EMPTY = { name:"", description:"", promotion_id:"", teacher_id:"" };

export default function AdminModules() {
  const { t } = useLanguage();
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen,   setEditOpen]   = useState(false);
  const [editing,    setEditing]    = useState<Module | null>(null);
  const [form, setForm] = useState({ ...EMPTY });

  const { data: modules = [],    isLoading } = useApiQuery(["admin","modules"],    api.admin.getModules,    mockModules);
  const { data: teachers = [] }              = useApiQuery(["admin","teachers"],   api.admin.getTeachers,   mockTeachers);
  const { data: promotions = [] }            = useApiQuery(["admin","promotions"], api.admin.getPromotions, mockPromotions);

  const createMutation = useApiMutation((data: typeof form) => api.admin.createModule(data), {
    invalidateKeys:[["admin","modules"]], successMessage: t("create") + " OK",
    onSuccess: () => { setCreateOpen(false); setForm({...EMPTY}); },
  });

  const updateMutation = useApiMutation((data: Partial<Module>&{id:string}) => api.admin.updateModule(data.id, data), {
    invalidateKeys:[["admin","modules"]], successMessage: t("save") + " OK",
    onSuccess: () => { setEditOpen(false); setEditing(null); },
  });

  const deleteMutation = useApiMutation((id:string) => api.admin.deleteModule(id), {
    invalidateKeys:[["admin","modules"]],
  });

  const openEdit = (m: Module) => {
    setEditing(m);
    setForm({ name:m.name, description:m.description||"", promotion_id:String(m.promotion_id), teacher_id:String(m.teacher_id||"") });
    setEditOpen(true);
  };

  const getTeacher  = (tid: string) => teachers.find(te => String(te.id) === String(tid));
  const getPromo    = (pid: string) => promotions.find(p => String(p.id) === String(pid));

  // ⚠️ FIX: inline JSX, no nested component definition
  const moduleFormFields = (
    <div className="space-y-4 pt-2">
      <div className="space-y-1.5">
        <Label>{t("moduleName")}</Label>
        <Input value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))}/>
      </div>
      <div className="space-y-1.5">
        <Label>{t("description")}</Label>
        <Textarea value={form.description} onChange={e => setForm(f => ({...f, description: e.target.value}))} rows={2}/>
      </div>
      <div className="space-y-1.5">
        <Label>{t("promotion")}</Label>
        <Select value={form.promotion_id} onValueChange={v => setForm(f => ({...f, promotion_id: v}))}>
          <SelectTrigger><SelectValue placeholder={t("promotion")}/></SelectTrigger>
          <SelectContent>{promotions.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.level} {p.field} — {p.academic_year}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label>{t("teacher")}</Label>
        <Select value={form.teacher_id} onValueChange={v => setForm(f => ({...f, teacher_id: v}))}>
          <SelectTrigger><SelectValue placeholder={t("teacher")}/></SelectTrigger>
          <SelectContent>{teachers.map(te => <SelectItem key={te.id} value={String(te.id)}>{te.first_name} {te.last_name}</SelectItem>)}</SelectContent>
        </Select>
      </div>
    </div>
  );

  if (isLoading) return (
    <div className="space-y-6 animate-fade-in"><Skeleton className="h-8 w-48"/>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(6)].map((_,i) => <Skeleton key={i} className="h-36"/>)}</div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("modules")}</h1>
          <p className="text-sm text-muted-foreground">{modules.length} modules</p>
        </div>
        <Button size="sm" className="gap-1" onClick={() => { setForm({...EMPTY}); setCreateOpen(true); }}>
          <BookOpen className="h-4 w-4"/> {t("create")}
        </Button>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("create")} — {t("modules")}</DialogTitle></DialogHeader>
          {moduleFormFields}
          <Button className="w-full mt-2" disabled={createMutation.isPending} onClick={() => createMutation.mutate(form)}>
            {createMutation.isPending ? "..." : t("create")}
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("edit")} — {t("modules")}</DialogTitle></DialogHeader>
          {moduleFormFields}
          <Button className="w-full mt-2" disabled={updateMutation.isPending} onClick={() => editing && updateMutation.mutate({id:editing.id,...form})}>
            {updateMutation.isPending ? "..." : t("save")}
          </Button>
        </DialogContent>
      </Dialog>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {modules.length === 0 && <p className="text-muted-foreground col-span-3 text-center py-8">—</p>}
        {modules.map(m => {
          const teacher = getTeacher(m.teacher_id);
          const promo   = getPromo(m.promotion_id);
          return (
            <Card key={m.id} className="stat-card">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold">{m.name}</h3>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(m)}><Pencil className="h-3 w-3"/></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteMutation.mutate(m.id)}><Trash2 className="h-3 w-3"/></Button>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mb-3">{m.description}</p>
                <div className="flex flex-wrap gap-2">
                  {promo && <Badge variant="secondary" className="text-xs">{promo.level} {promo.field}</Badge>}
                  {teacher && <Badge variant="outline" className="text-xs gap-1"><User className="h-3 w-3"/>{teacher.first_name} {teacher.last_name}</Badge>}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
