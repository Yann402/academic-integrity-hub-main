import { useEffect } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bell, FolderKanban, CheckCircle, XCircle, FileText } from "lucide-react";
import { mockNotifications } from "@/data/mockData";
import { api } from "@/services/api";
import { useApiQuery, useApiMutation } from "@/hooks/useApiQuery";
import { Skeleton } from "@/components/ui/skeleton";

const typeIcon: Record<string, React.ElementType> = {
  NEW_PROJECT:      FolderKanban,
  REPORT_VALIDATED: CheckCircle,
  REPORT_REJECTED:  XCircle,
  REPORT_SUBMITTED: FileText,
};

const typeColor: Record<string, string> = {
  NEW_PROJECT:      "text-primary",
  REPORT_VALIDATED: "text-green-500",
  REPORT_REJECTED:  "text-destructive",
  REPORT_SUBMITTED: "text-blue-400",
};

export default function NotificationsPage() {
  const { t } = useLanguage();
  const { user } = useAuth();

  const { data: notifications = [], isLoading } = useApiQuery(
    ["notifications"],
    api.notifications.getAll,
    mockNotifications.filter(n => n.user_id === user?.id),
    { staleTime: 0 }  // always refetch notifications
  );

  const markReadMutation = useApiMutation(
    (id: string) => api.notifications.markAsRead(id),
    { invalidateKeys: [["notifications"]] }
  );

  // Auto-mark all unread as read when page opens (after a short delay for UX)
  useEffect(() => {
    const unread = notifications.filter(n => !n.is_read);
    if (unread.length === 0) return;
    const timer = setTimeout(() => {
      unread.forEach(n => markReadMutation.mutate(n.id));
    }, 1500); // 1.5s delay so user can see unread count before it clears
    return () => clearTimeout(timer);
  }, [notifications.length]); // run once when notifications load

  if (isLoading) return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <Skeleton className="h-8 w-48"/>
      <div className="space-y-2">{[...Array(3)].map((_,i) => <Skeleton key={i} className="h-16"/>)}</div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Bell className="h-6 w-6"/> {t("notifications")}
        </h1>
        {notifications.filter(n => !n.is_read).length > 0 && (
          <Badge variant="destructive" className="text-xs">
            {notifications.filter(n => !n.is_read).length} non lue(s)
          </Badge>
        )}
      </div>

      {notifications.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">{t("noNotifications")}</p>
      ) : (
        <div className="space-y-2">
          {notifications.map(n => {
            const Icon  = typeIcon[n.type]  || Bell;
            const color = typeColor[n.type] || "text-muted-foreground";
            return (
              <Card key={n.id} className={`glass-card transition-all ${n.is_read ? "opacity-60" : "border-primary/20"}`}>
                <CardContent className="p-4 flex items-center gap-3">
                  <Icon className={`h-5 w-5 shrink-0 ${color}`}/>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${n.is_read ? "" : "font-medium"}`}>{n.message}</p>
                    <p className="text-xs text-muted-foreground">{new Date(n.created_at).toLocaleString()}</p>
                  </div>
                  {!n.is_read && <div className="w-2 h-2 rounded-full bg-primary shrink-0"/>}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
