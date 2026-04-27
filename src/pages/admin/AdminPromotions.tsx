import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, Users } from "lucide-react";
import { mockPromotions, mockStudents } from "@/data/mockData";
import { api, type Promotion } from "@/services/api";
import { useApiQuery, useApiMutation } from "@/hooks/useApiQuery";
import { Skeleton } from "@/components/ui/skeleton";

const EMPTY = { level:"", field:"", academic_year:"" };

export default function AdminPromotions() {
  const { t } = useLanguage();
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen,   setEditOpen]   = useState(false);
  const [editing,    setEditing]    = useState<Promotion | null>(null);
  const [form, setForm] = useState({ ...EMPTY });

  const { data: promotions = [], isLoading } = useApiQuery(["admin","promotions"], api.admin.getPromotions, mockPromotions);
  const { data: students = [] }              = useApiQuery(["admin","students"],   api.admin.getStudents,   mockStudents);

  const createMutation = useApiMutation((data: typeof form) => api.admin.createPromotion(data), {
    invalidateKeys:[["admin","promotions"]], successMessage: t("create") + " OK",
    onSuccess: () => { setCreateOpen(false); setForm({...EMPTY}); },
  });

  const updateMutation = useApiMutation((data: Partial<Promotion>&{id:string}) => api.admin.updatePromotion(data.id, data), {
    invalidateKeys:[["admin","promotions"]], successMessage: t("save") + " OK",
    onSuccess: () => { setEditOpen(false); setEditing(null); },
  });

  const deleteMutation = useApiMutation((id:string) => api.admin.deletePromotion(id), {
    invalidateKeys:[["admin","promotions"],["admin","students"]],
  });

  const openEdit = (p: Promotion) => {
    setEditing(p);
    setForm({ level:p.level, field:p.field, academic_year:p.academic_year });
    setEditOpen(true);
  };

  // ⚠️ FIX: inline JSX — no nested component
  const promoFormFields = (
    <div className="space-y-4 pt-2">
      <div className="space-y-1.5">
        <Label>{t("level")}</Label>
        <Input value={form.level} onChange={e => setForm(f => ({...f, level: e.target.value}))} placeholder="L3, M1, M2..."/>
      </div>
      <div className="space-y-1.5">
        <Label>{t("field")}</Label>
        <Input value={form.field} onChange={e => setForm(f => ({...f, field: e.target.value}))} placeholder="Informatique"/>
      </div>
      <div className="space-y-1.5">
        <Label>{t("academicYear")}</Label>
        <Input value={form.academic_year} onChange={e => setForm(f => ({...f, academic_year: e.target.value}))} placeholder="2024-2025"/>
      </div>
    </div>
  );

  if (isLoading) return (
    <div className="space-y-6 animate-fade-in"><Skeleton className="h-8 w-48"/>
      <div className="grid md:grid-cols-2 gap-4">{[...Array(4)].map((_,i) => <Skeleton key={i} className="h-32"/>)}</div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("promotions")}</h1>
          <p className="text-sm text-muted-foreground">{promotions.length} promotions</p>
        </div>
        <Button size="sm" className="gap-1" onClick={() => { setForm({...EMPTY}); setCreateOpen(true); }}>
          <Plus className="h-4 w-4"/> {t("create")}
        </Button>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("create")} — {t("promotion")}</DialogTitle></DialogHeader>
          {promoFormFields}
          <Button className="w-full mt-2" disabled={createMutation.isPending} onClick={() => createMutation.mutate(form)}>
            {createMutation.isPending ? "..." : t("create")}
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("edit")} — {t("promotion")}</DialogTitle></DialogHeader>
          {promoFormFields}
          <Button className="w-full mt-2" disabled={updateMutation.isPending} onClick={() => editing && updateMutation.mutate({id:editing.id,...form})}>
            {updateMutation.isPending ? "..." : t("save")}
          </Button>
        </DialogContent>
      </Dialog>

      <div className="grid md:grid-cols-2 gap-4">
        {promotions.length === 0 && <p className="text-muted-foreground col-span-2 text-center py-8">—</p>}
        {promotions.map(p => {
          const count = students.filter(s => String(s.promotion_id) === String(p.id)).length;
          return (
            <Card key={p.id} className="stat-card">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-lg">{p.level} — {p.field}</h3>
                    <p className="text-sm text-muted-foreground">{p.academic_year}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(p)}><Pencil className="h-3.5 w-3.5"/></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => deleteMutation.mutate(p.id)}><Trash2 className="h-3.5 w-3.5"/></Button>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground"/>
                  <span className="text-sm text-muted-foreground">{count} {t("students").toLowerCase()}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
