import React, { useEffect, useState } from "react";
import {
  FolderKanban,
  Award,
  Briefcase,
  Zap,
  Mail,
  ExternalLink,
  Plus,
  Download,
  RefreshCw,
  ShieldCheck,
  ChevronRight,
  Sliders,
} from "lucide-react";
import { supabase } from "@/src/lib/supabase";
import { toast } from "sonner";
import { auditLogger } from "@/src/lib/auditLogger";
import { PageHeader } from "@/src/components/shared/page-header";
import { DashboardKpiCard } from "@/src/components/shared/kpi-card";
import { StatusBadge } from "@/src/components/shared/status-badge";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { Empty } from "@/src/components/ui/empty";

interface OverviewStats {
  projectsCount: number;
  certificationsCount: number;
  certCategoriesCount: number;
  experienceCount: number;
  skillsCount: number;
  messagesCount: number;
  unreadMessagesCount: number;
  aboutPhotosCount: number;
}

interface RecentMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  created_at: string;
  is_read: boolean;
}

interface OverviewManagerProps {
  onNavigate: (menuKey: string) => void;
  userEmail?: string;
}

export default function OverviewManager({
  onNavigate,
  userEmail,
}: OverviewManagerProps) {
  const [stats, setStats] = useState<OverviewStats>({
    projectsCount: 0,
    certificationsCount: 0,
    certCategoriesCount: 0,
    experienceCount: 0,
    skillsCount: 0,
    messagesCount: 0,
    unreadMessagesCount: 0,
    aboutPhotosCount: 0,
  });
  const [recentMessages, setRecentMessages] = useState<RecentMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [pingLatency, setPingLatency] = useState<number | null>(null);

  const fetchOverviewData = async () => {
    setIsLoading(true);
    const startTime = performance.now();
    try {
      const [
        { count: projCount },
        { count: certCount },
        { count: catCount },
        { count: expCount },
        { count: skillCount },
        { count: msgCount },
        { count: unreadCount },
        { count: photoCount },
        { data: latestMessages },
      ] = await Promise.all([
        supabase.from("projects").select("id", { count: "exact", head: true }),
        supabase.from("certifications").select("id", { count: "exact", head: true }),
        supabase.from("cert_categories").select("id", { count: "exact", head: true }),
        supabase.from("experience").select("id", { count: "exact", head: true }),
        supabase.from("skills").select("id", { count: "exact", head: true }),
        supabase.from("messages").select("id", { count: "exact", head: true }),
        supabase
          .from("messages")
          .select("id", { count: "exact", head: true })
          .eq("is_read", false),
        supabase.from("about_photos").select("id", { count: "exact", head: true }),
        supabase
          .from("messages")
          .select("id, name, email, message, created_at, is_read")
          .order("created_at", { ascending: false })
          .limit(4),
      ]);

      const endTime = performance.now();
      setPingLatency(Math.round(endTime - startTime));

      setStats({
        projectsCount: projCount || 0,
        certificationsCount: certCount || 0,
        certCategoriesCount: catCount || 0,
        experienceCount: expCount || 0,
        skillsCount: skillCount || 0,
        messagesCount: msgCount || 0,
        unreadMessagesCount: unreadCount || 0,
        aboutPhotosCount: photoCount || 0,
      });

      setRecentMessages((latestMessages as RecentMessage[]) || []);
    } catch {
      toast.error("Gagal memuat data statistik dashboard.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOverviewData();
  }, []);

  const handleExportBackup = async () => {
    setIsExporting(true);
    try {
      const [projects, certs, categories, experiences, skills, photos, messages] =
        await Promise.all([
          supabase.from("projects").select("*").limit(500),
          supabase.from("certifications").select("*").limit(500),
          supabase.from("cert_categories").select("*").limit(100),
          supabase.from("experience").select("*").limit(200),
          supabase.from("skills").select("*").limit(200),
          supabase.from("about_photos").select("*").limit(100),
          supabase.from("messages").select("*").limit(500),
        ]);

      const backupData = {
        exportedAt: new Date().toISOString(),
        site: "Portfolio Muhamad Izzul Islam",
        author: userEmail || "Administrator",
        data: {
          projects: projects.data || [],
          certifications: certs.data || [],
          categories: categories.data || [],
          experience: experiences.data || [],
          skills: skills.data || [],
          aboutPhotos: photos.data || [],
          messages: messages.data || [],
        },
      };

      const blob = new Blob([JSON.stringify(backupData, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      auditLogger.log(
        "Export Backup JSON",
        "system",
        "Berhasil mengunduh salinan cadangan database portfolio.",
      );

      toast.success("Cadangan data portfolio (.json) berhasil diunduh!");
    } catch {
      toast.error("Gagal mengekspor data backup.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Portfolio Command Center"
        description="Ringkasan eksekutif, metrik performa konten, dan kontrol terpusat portofolio Anda."
        badge={
          pingLatency !== null ? (
            <StatusBadge
              tone="success"
              label={`Database Aktif - ${pingLatency} ms`}
            />
          ) : undefined
        }
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={fetchOverviewData}
              disabled={isLoading}
              title="Refresh Data"
              aria-label="Refresh Data"
            >
              <RefreshCw className={isLoading ? "animate-spin" : ""} />
            </Button>
            <Button asChild>
              <a href="/" target="_blank" rel="noopener noreferrer">
                <ExternalLink />
                <span>Live Preview</span>
              </a>
            </Button>
          </>
        }
      />

      {/* KPI Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardKpiCard
          label="Total Proyek"
          value={isLoading ? "-" : stats.projectsCount}
          sublabel="Karya & Studi Kasus"
          icon={FolderKanban}
          tone="blue"
          onClick={() => onNavigate("projects")}
        />
        <DashboardKpiCard
          label="Lisensi & Sertifikat"
          value={isLoading ? "-" : stats.certificationsCount}
          sublabel={`${stats.certCategoriesCount} Kategori`}
          icon={Award}
          tone="emerald"
          onClick={() => onNavigate("certifications")}
        />
        <DashboardKpiCard
          label="Pesan Masuk"
          value={isLoading ? "-" : stats.messagesCount}
          sublabel={
            stats.unreadMessagesCount > 0
              ? `${stats.unreadMessagesCount} Belum Dibaca`
              : "Semua Sudah Dibaca"
          }
          icon={Mail}
          tone={stats.unreadMessagesCount > 0 ? "amber" : "purple"}
          onClick={() => onNavigate("messages")}
        />
        <DashboardKpiCard
          label="Pengalaman & Keahlian"
          value={
            isLoading ? "-" : stats.experienceCount + stats.skillsCount
          }
          sublabel={`${stats.experienceCount} Karir - ${stats.skillsCount} Tools`}
          icon={Briefcase}
          tone="rose"
          onClick={() => onNavigate("experience")}
        />
      </div>

      {/* Main Grid: Quick Actions & Recent Messages */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader className="border-b border-border/70 px-6 py-4">
            <CardTitle className="text-base">Aksi Cepat</CardTitle>
            <CardDescription>
              Pintasan pengelolaan konten dan pencadangan data.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 flex flex-col gap-2.5">
            <Button
              type="button"
              variant="outline"
              className="justify-between"
              onClick={() => onNavigate("projects")}
            >
              <span className="inline-flex items-center gap-2">
                <Plus className="size-4 text-primary" />
                Kelola Proyek
              </span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </Button>
            <Button
              type="button"
              variant="outline"
              className="justify-between"
              onClick={() => onNavigate("certifications")}
            >
              <span className="inline-flex items-center gap-2">
                <Award className="size-4 text-primary" />
                Kelola Sertifikat
              </span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </Button>
            <Button
              type="button"
              variant="outline"
              className="justify-between"
              onClick={() => onNavigate("settings")}
            >
              <span className="inline-flex items-center gap-2">
                <Sliders className="size-4 text-primary" />
                Pengaturan Site & Hero
              </span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </Button>
            <Button
              type="button"
              variant="outline"
              className="justify-between"
              onClick={() => onNavigate("system")}
            >
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary" />
                System Health & Audit
              </span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </Button>
            <Button
              type="button"
              onClick={handleExportBackup}
              loading={isExporting}
              className="mt-2"
            >
              <Download className="size-4" />
              Export Backup JSON
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 overflow-hidden">
          <CardHeader className="border-b border-border/70 px-6 py-4 flex flex-row items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <CardTitle className="text-base">Pesan Masuk Terbaru</CardTitle>
              <CardDescription>
                Ringkasan 4 pesan terakhir dari formulir kontak.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onNavigate("messages")}
            >
              Lihat Semua
              <ChevronRight className="size-4" />
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {recentMessages.length === 0 ? (
              <Empty
                icon={Mail}
                title="Belum ada pesan masuk"
                description="Pesan dari pengunjung melalui formulir kontak akan muncul di sini."
              />
            ) : (
              <div className="divide-y divide-border/70">
                {recentMessages.map((msg) => (
                  <div
                    key={msg.id}
                    onClick={() => onNavigate("messages")}
                    className="px-6 py-4 flex items-start justify-between gap-4 hover:bg-muted/30 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-foreground">
                          {msg.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          - {msg.email}
                        </span>
                        {!msg.is_read && (
                          <StatusBadge tone="warning" label="Baru" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                        {msg.message}
                      </p>
                    </div>
                    <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
                      {new Date(msg.created_at).toLocaleDateString("id-ID", {
                        day: "2-digit",
                        month: "short",
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
