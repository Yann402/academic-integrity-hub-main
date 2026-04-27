import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import { mockStudents, mockPromotions } from "@/data/mockData";
import { api, type Student } from "@/services/api";
import { useApiQuery, useApiMutation } from "@/hooks/useApiQuery";
import { Skeleton } from "@/components/ui/skeleton";

const EMPTY = { first_name:"", last_name:"", email:"", password:"", student_number:"", promotion_id:"" };

export default function AdminStudents() {
  const { t } = useLanguage();
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen,   setEditOpen]   = useState(false);
  const [editing,    setEditing]    = useState<Student | null>(null);
  const [form, setForm] = useState({ ...EMPTY });

  const { data: students = [], isLoading } = useApiQuery(["admin","students"], api.admin.getStudents, mockStudents);
  const { data: promotions = [] }          = useApiQuery(["admin","promotions"], api.admin.getPromotions, mockPromotions);

  const createMutation = useApiMutation((data: typeof form) => api.admin.createStudent(data), {
    invalidateKeys:[["admin","students"]], successMessage: t("accountCreated"),
    onSuccess: () => { setCreateOpen(false); setForm({...EMPTY}); },
  });

  const updateMutation = useApiMutation((data: Partial<Student> & {id:string}) => api.admin.updateStudent(data.id, data), {
    invalidateKeys:[["admin","students"]], successMessage: t("accountUpdated"),
    onSuccess: () => { setEditOpen(false); setEditing(null); },
  });

  const deleteMutation = useApiMutation((id:string) => api.admin.deleteStudent(id), {
    invalidateKeys:[["admin","students"]], successMessage: t("accountDeleted"),
  });

  const openEdit = (s: Student) => {
    setEditing(s);
    setForm({ first_name:s.first_name, last_name:s.last_name, email:s.email, password:"", student_number:s.student_number, promotion_id:String(s.promotion_id) });
    setEditOpen(true);
  };

  const fld = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm(f=>({...f,[k]:e.target.value}));

  const getPromoLabel = (pid: string) => {
    const p = promotions.find(pr => String(pr.id) === String(pid));
    return p ? `${p.level} ${p.field}` : pid;
  };

  const filtered = students.filter(s =>
    s.first_name.toLowerCase().includes(search.toLowerCase()) ||
    s.last_name.toLowerCase().includes(search.toLowerCase()) ||
    (s.student_number||"").toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) return <div className="space-y-6"><Skeleton className="h-8 w-48"/><Skeleton className="h-96"/></div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("students")}</h1>
          <p className="text-sm text-muted-foreground">{students.length} {t("students").toLowerCase()}</p>
        </div>
        <Button size="sm" className="gap-1" onClick={() => { setForm({...EMPTY}); setCreateOpen(true); }}>
          <Plus className="h-4 w-4"/> {t("createAccount")}
        </Button>
      </div>

      {/* Create */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("createAccount")} — {t("student")}</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>{t("firstName")}</Label><Input value={form.first_name} onChange={fld("first_name")} placeholder="John"/></div>
              <div className="space-y-1.5"><Label>{t("lastName")}</Label><Input value={form.last_name} onChange={fld("last_name")} placeholder="Doe"/></div>
            </div>
            <div className="space-y-1.5"><Label>{t("email")}</Label><Input type="email" value={form.email} onChange={fld("email")} placeholder="john@univ.fr"/></div>
            <div className="space-y-1.5"><Label>{t("studentNumber")}</Label><Input value={form.student_number} onChange={fld("student_number")} placeholder="STU009"/></div>
            <div className="space-y-1.5">
              <Label>{t("promotion")}</Label>
              <Select value={form.promotion_id} onValueChange={v=>setForm(f=>({...f,promotion_id:v}))}>
                <SelectTrigger><SelectValue placeholder={t("promotion")}/></SelectTrigger>
                <SelectContent>{promotions.map(p=><SelectItem key={p.id} value={String(p.id)}>{p.level} {p.field} — {p.academic_year}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>{t("password")}</Label><Input type="password" value={form.password} onChange={fld("password")} placeholder="••••••••"/></div>
            <Button className="w-full" disabled={createMutation.isPending} onClick={()=>createMutation.mutate(form)}>
              {createMutation.isPending?"...":t("createAccount")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("edit")} — {t("student")}</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>{t("firstName")}</Label><Input value={form.first_name} onChange={fld("first_name")}/></div>
              <div className="space-y-1.5"><Label>{t("lastName")}</Label><Input value={form.last_name} onChange={fld("last_name")}/></div>
            </div>
            <div className="space-y-1.5"><Label>{t("email")}</Label><Input type="email" value={form.email} onChange={fld("email")}/></div>
            <div className="space-y-1.5"><Label>{t("studentNumber")}</Label><Input value={form.student_number} onChange={fld("student_number")}/></div>
            <div className="space-y-1.5">
              <Label>{t("promotion")}</Label>
              <Select value={form.promotion_id} onValueChange={v=>setForm(f=>({...f,promotion_id:v}))}>
                <SelectTrigger><SelectValue/></SelectTrigger>
                <SelectContent>{promotions.map(p=><SelectItem key={p.id} value={String(p.id)}>{p.level} {p.field} — {p.academic_year}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <Button className="w-full" disabled={updateMutation.isPending} onClick={()=>editing&&updateMutation.mutate({id:editing.id,...form})}>
              {updateMutation.isPending?"...":t("save")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Card className="glass-card">
        <CardHeader className="pb-3">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
            <Input placeholder={t("search")} value={search} onChange={e=>setSearch(e.target.value)} className="pl-9"/>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("studentNumber")}</TableHead><TableHead>{t("firstName")}</TableHead>
                <TableHead>{t("lastName")}</TableHead><TableHead>{t("email")}</TableHead>
                <TableHead>{t("promotion")}</TableHead><TableHead>{t("actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length===0&&<TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">—</TableCell></TableRow>}
              {filtered.map(s=>(
                <TableRow key={s.id}>
                  <TableCell className="font-mono text-sm">{s.student_number}</TableCell>
                  <TableCell>{s.first_name}</TableCell><TableCell>{s.last_name}</TableCell>
                  <TableCell className="text-muted-foreground">{s.email}</TableCell>
                  <TableCell><Badge variant="secondary" className="text-xs">{getPromoLabel(s.promotion_id)}</Badge></TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={()=>openEdit(s)}><Pencil className="h-3.5 w-3.5"/></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={()=>deleteMutation.mutate(s.id)}><Trash2 className="h-3.5 w-3.5"/></Button>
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
