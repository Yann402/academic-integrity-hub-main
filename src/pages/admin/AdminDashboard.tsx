import { useLanguage } from "@/contexts/LanguageContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GraduationCap, Users, FileText, FolderKanban, CheckCircle, XCircle, Clock, Eye } from "lucide-react";
import {
  mockStudents, mockTeachers, mockReports, mockProjects,
  plagiarismTrendsData, studentsPerPromotionData, reportStatusData, plagiarismScoreDistribution,
} from "@/data/mockData";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend,
} from "recharts";
import { api } from "@/services/api";
import { useApiQuery } from "@/hooks/useApiQuery";
import { Skeleton } from "@/components/ui/skeleton";

const COLORS = [
  "hsl(142, 60%, 40%)",
  "hsl(0, 72%, 51%)",
  "hsl(38, 92%, 50%)",
  "hsl(220, 70%, 55%)",
];

const fallbackStats = {
  totalStudents: mockStudents.length,
  totalTeachers: mockTeachers.length,
  totalReports: mockReports.length,
  totalProjects: mockProjects.length,
  validated: mockReports.filter((r) => r.status === "VALIDATED").length,
  rejected: mockReports.filter((r) => r.status === "REJECTED").length,
  pending: mockReports.filter((r) => r.status === "PENDING").length,
  inReview: mockReports.filter((r) => r.status === "IN_REVIEW").length,
  studentsPerPromotion: studentsPerPromotionData,
  reportStatusData,
  plagiarismTrends: plagiarismTrendsData,
  plagiarismScoreDistribution,
};

export default function AdminDashboard() {
  const { t } = useLanguage();
  const { data: stats, isLoading } = useApiQuery(
    ["admin", "stats"],
    api.admin.getStats,
    fallbackStats
  );

  if (isLoading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      </div>
    );
  }

  const statCards = [
    { label: t("totalStudents"), value: stats.totalStudents, icon: GraduationCap, color: "text-primary" },
    { label: t("totalTeachers"), value: stats.totalTeachers, icon: Users, color: "text-accent" },
    { label: t("totalReports"), value: stats.totalReports, icon: FileText, color: "text-info" },
    { label: t("totalProjects"), value: stats.totalProjects, icon: FolderKanban, color: "text-warning" },
  ];

  const statusCards = [
    { label: t("validatedReports"), value: stats.validated, icon: CheckCircle, color: "text-success" },
    { label: t("rejectedReports"), value: stats.rejected, icon: XCircle, color: "text-destructive" },
    { label: t("pendingReports"), value: stats.pending, icon: Clock, color: "text-warning" },
    { label: t("inReview"), value: stats.inReview, icon: Eye, color: "text-info" },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">{t("dashboard")}</h1>
        <p className="text-muted-foreground text-sm">{t("admin")} — Overview</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <Card key={s.label} className="stat-card">
            <CardContent className="p-4 flex items-center gap-4">
              <div className={`p-2.5 rounded-lg bg-muted ${s.color}`}>
                <s.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statusCards.map((s) => (
          <Card key={s.label} className="glass-card">
            <CardContent className="p-4 flex items-center gap-3">
              <s.icon className={`h-5 w-5 ${s.color}`} />
              <div>
                <p className="text-xl font-bold">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{t("plagiarismTrends")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={stats.plagiarismTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
                <Legend />
                <Line type="monotone" dataKey="lexical" stroke="hsl(var(--chart-lexical))" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="semantic" stroke="hsl(var(--chart-semantic))" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="structural" stroke="hsl(var(--chart-structural))" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{t("validatedVsRejected")}</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-center">
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={stats.reportStatusData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={4} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                  {stats.reportStatusData.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{t("studentsPerPromotion")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={stats.studentsPerPromotion}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{t("plagiarismDistribution")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={stats.plagiarismScoreDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="range" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} />
                <Bar dataKey="count" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
