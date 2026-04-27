import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import { mockTeachers } from "@/data/mockData";
import { api, type Teacher } from "@/services/api";
import { useApiQuery, useApiMutation } from "@/hooks/useApiQuery";
import { Skeleton } from "@/components/ui/skeleton";

const EMPTY = { first_name:"", last_name:"", email:"", password:"", department:"", specialization:"" };

export default function AdminTeachers() {
  const { t } = useLanguage();
  const [search, setSearch]       = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen,   setEditOpen]   = useState(false);
  const [editing,    setEditing]    = useState<Teacher | null>(null);
  const [form, setForm] = useState({ ...EMPTY });

  const { data: teachers = [], isLoading } = useApiQuery(["admin","teachers"], api.admin.getTeachers, mockTeachers);

  const createMutation = useApiMutation((data: typeof form) => api.admin.createTeacher(data), {
    invalidateKeys:[["admin","teachers"]], successMessage: t("accountCreated"),
    onSuccess: () => { setCreateOpen(false); setForm({...EMPTY}); },
  });

  const updateMutation = useApiMutation((data: Partial<Teacher>&{id:string}) => api.admin.updateTeacher(data.id, data), {
    invalidateKeys:[["admin","teachers"]], successMessage: t("accountUpdated"),
    onSuccess: () => { setEditOpen(false); setEditing(null); },
  });

  const deleteMutation = useApiMutation((id:string) => api.admin.deleteTeacher(id), {
    invalidateKeys:[["admin","teachers"]], successMessage: t("accountDeleted"),
  });

  const openEdit = (te: Teacher) => {
    setEditing(te);
    setForm({ first_name:te.first_name, last_name:te.last_name, email:te.email, password:"", department:te.department||"", specialization:te.specialization||"" });
    setEditOpen(true);
  };

  // ⚠️ FIX: no nested component — inline onChange handlers to avoid focus loss
  const fld = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const filtered = teachers.filter(te =>
    te.first_name.toLowerCase().includes(search.toLowerCase()) ||
    te.last_name.toLowerCase().includes(search.toLowerCase()) ||
    (te.email||"").toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) return <div className="space-y-6"><Skeleton className="h-8 w-48"/><Skeleton className="h-96"/></div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("teachers")}</h1>
          <p className="text-sm text-muted-foreground">{teachers.length} {t("teachers").toLowerCase()}</p>
        </div>
        <Button size="sm" className="gap-1" onClick={() => { setForm({...EMPTY}); setCreateOpen(true); }}>
          <Plus className="h-4 w-4"/> {t("createAccount")}
        </Button>
      </div>

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("createAccount")} — {t("teacher")}</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>{t("firstName")}</Label><Input value={form.first_name} onChange={fld("first_name")}/></div>
              <div className="space-y-1.5"><Label>{t("lastName")}</Label><Input value={form.last_name} onChange={fld("last_name")}/></div>
            </div>
            <div className="space-y-1.5"><Label>{t("email")}</Label><Input type="email" value={form.email} onChange={fld("email")}/></div>
            <div className="space-y-1.5"><Label>{t("department")}</Label><Input value={form.department} onChange={fld("department")}/></div>
            <div className="space-y-1.5"><Label>{t("specialization")}</Label><Input value={form.specialization} onChange={fld("specialization")}/></div>
            <div className="space-y-1.5"><Label>{t("password")}</Label><Input type="password" value={form.password} onChange={fld("password")} placeholder="••••••••"/></div>
            <Button className="w-full" disabled={createMutation.isPending} onClick={() => createMutation.mutate(form)}>
              {createMutation.isPending ? "..." : t("createAccount")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("edit")} — {t("teacher")}</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>{t("firstName")}</Label><Input value={form.first_name} onChange={fld("first_name")}/></div>
              <div className="space-y-1.5"><Label>{t("lastName")}</Label><Input value={form.last_name} onChange={fld("last_name")}/></div>
            </div>
            <div className="space-y-1.5"><Label>{t("email")}</Label><Input type="email" value={form.email} onChange={fld("email")}/></div>
            <div className="space-y-1.5"><Label>{t("department")}</Label><Input value={form.department} onChange={fld("department")}/></div>
            <div className="space-y-1.5"><Label>{t("specialization")}</Label><Input value={form.specialization} onChange={fld("specialization")}/></div>
            <Button className="w-full" disabled={updateMutation.isPending} onClick={() => editing && updateMutation.mutate({id:editing.id,...form})}>
              {updateMutation.isPending ? "..." : t("save")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Card className="glass-card">
        <CardHeader className="pb-3">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
            <Input placeholder={t("search")} value={search} onChange={e => setSearch(e.target.value)} className="pl-9"/>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("firstName")}</TableHead><TableHead>{t("lastName")}</TableHead>
                <TableHead>{t("email")}</TableHead><TableHead>{t("department")}</TableHead>
                <TableHead>{t("specialization")}</TableHead><TableHead>{t("actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length===0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">—</TableCell></TableRow>}
              {filtered.map(te => (
                <TableRow key={te.id}>
                  <TableCell>{te.first_name}</TableCell><TableCell>{te.last_name}</TableCell>
                  <TableCell className="text-muted-foreground">{te.email}</TableCell>
                  <TableCell>{te.department}</TableCell><TableCell>{te.specialization}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(te)}><Pencil className="h-3.5 w-3.5"/></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => deleteMutation.mutate(te.id)}><Trash2 className="h-3.5 w-3.5"/></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
