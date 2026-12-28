import React, { useEffect, useState } from "react";
import {
  FolderKanban,
  Award,
  Briefcase,
  Zap,
  Mail,
  Plus,
  Download,
  RefreshCw,
  ShieldCheck,
  ChevronRight,
  Sliders,
} from "lucide-react";
import { supabase } from "@/src/lib/supabase";
import { downloadCmsBackup } from "@/src/lib/api/cmsMaintenance";
import { toast } from "sonner";
import { auditLogger } from "@/src/lib/auditLogger";
import { PageHeader } from "@/src/components/shared/page-header";
import { DashboardKpiCard } from "@/src/components/shared/kpi-card";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { Empty } from "@/src/components/ui/empty";
import { Tooltip } from "@/src/components/ui/Tooltip";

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

// Count-only cache belongs to this authenticated CMS session. Never retain inbox text.
export type OverviewCache = { stats: OverviewStats; until: number };

interface OverviewManagerProps {
  onNavigate: (menuKey: string) => void;
  userEmail?: string;
  cache: React.MutableRefObject<OverviewCache | null>;
}

export default function OverviewManager({
  onNavigate,
  userEmail,
  cache,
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

  const fetchOverviewData = async (force = false) => {
    const cached = !force && cache.current && cache.current.until > Date.now() ? cache.current.stats : null;
    setIsLoading(true);
    try {
      const counts = cached ? [] : [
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
      ];
      const results = await Promise.all([
        ...counts,
        supabase
          .from("messages")
          .select("id, name, email, message, created_at, is_read")
          .order("created_at", { ascending: false })
          .limit(4),
      ]);

      const failure = results.find((result) => result.error);
      if (failure) throw failure.error;
      const [projCount, certCount, catCount, expCount, skillCount, msgCount, unreadCount, photoCount] = results.map((result) => result.count);
      const latestMessages = results.at(-1)?.data;

      const next = cached ?? {
        projectsCount: projCount || 0,
        certificationsCount: certCount || 0,
        certCategoriesCount: catCount || 0,
        experienceCount: expCount || 0,
        skillsCount: skillCount || 0,
        messagesCount: msgCount || 0,
        unreadMessagesCount: unreadCount || 0,
        aboutPhotosCount: photoCount || 0,
      };
      if (!cached) cache.current = { stats: next, until: Date.now() + 15000 };
      setStats(next);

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

  const handleExportBackup = async (scope: "content" | "inbox" = "content") => {
    setIsExporting(true);
    try {
      const { tables, rows } = await downloadCmsBackup(userEmail, scope);
      auditLogger.log("Export Backup JSON", "system", `Ekspor ${scope} dari ${tables} tabel (${rows} baris).`);
      toast.success(`Cadangan diunduh. ${tables} tabel dan ${rows} baris.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengekspor data backup.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Portfolio Command Center"
        description="Ringkasan eksekutif, metrik performa konten, dan kontrol terpusat portofolio Anda."
        actions={
          <Tooltip label="Refresh Data" side="bottom">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => void fetchOverviewData(true)}
              disabled={isLoading}
              aria-label="Refresh Data"
            >
              <RefreshCw className={isLoading ? "animate-spin" : ""} />
            </Button>
          </Tooltip>
        }
      />

      {/* KPI Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardKpiCard
          label="Total Proyek"
          value={isLoading ? "-" : stats.projectsCount}
          sublabel="Karya di portofolio"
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
          onClick={() => onNavigate("experience-work")}
        />
      </div>

      {/* Main Grid: Quick Actions & Recent Messages */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="min-w-0 lg:col-span-1">
          <CardHeader className="border-b border-border/70 px-6 py-4">
            <CardTitle className="truncate text-base">Aksi Cepat</CardTitle>
            <CardDescription className="truncate" title="Pintasan pengelolaan konten dan pencadangan data.">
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
                Pengaturan Situs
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
              onClick={() => void handleExportBackup()}
              loading={isExporting}
              className="mt-2"
            >
              <Download className="size-4" />
              Ekspor Konten JSON
            </Button>
          </CardContent>
        </Card>

        <Card className="min-w-0 lg:col-span-2 overflow-hidden flex flex-col">
          <CardHeader className="border-b border-border/70 px-6 py-4">
            <CardTitle className="truncate text-base">Pesan Masuk Terbaru</CardTitle>
            <CardDescription className="truncate" title="Ringkasan 4 pesan terakhir dari formulir kontak.">
              Ringkasan 4 pesan terakhir dari formulir kontak.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 flex-1">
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
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                        {msg.message}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {new Date(msg.created_at).toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </span>
                      {!msg.is_read && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-none text-[11px] font-medium leading-none uppercase tracking-wider bg-amber-500/15 text-amber-400 border border-amber-500/35">
                          Baru
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
          <CardFooter className="border-t border-border/70 px-6 py-3 flex justify-end bg-muted/15">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onNavigate("messages")}
            >
              Lihat Semua
              <ChevronRight className="size-4" />
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
