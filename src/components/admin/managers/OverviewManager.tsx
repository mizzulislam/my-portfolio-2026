import { adminLabels } from "../adminLabels";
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
} from "@/src/components/ui/card";
import { Empty } from "@/src/components/ui/empty";
import { Tooltip } from "@/src/components/ui/Tooltip";

type OverviewStats = {
  projectsCount: number | null;
  certificationsCount: number | null;
  certCategoriesCount: number | null;
  experienceCount: number | null;
  messagesCount: number | null;
  unreadMessagesCount: number | null;
};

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
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [recentMessages, setRecentMessages] = useState<RecentMessage[] | null>(null);
  const [refreshedAt, setRefreshedAt] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const failed = stats && (Object.values(stats).some(value => value == null) || recentMessages === null);
  const refresh = () => setAttempt(value => value + 1);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    const options = { count: "exact", head: true } as const;
    const count = async (query: PromiseLike<{ count: number | null; error: unknown }>) => {
      try {
        const result = await query;
        return result.error ? null : result.count;
      } catch { return null; }
    };
    const latest = async () => {
      try {
        const { data, error } = await supabase.from("messages")
          .select("id, name, email, message, created_at, is_read")
          .order("created_at", { ascending: false }).limit(4);
        return error ? null : data as RecentMessage[] | null;
      } catch { return null; }
    };
    Promise.all([
      count(supabase.from("projects").select("id", options)),
      count(supabase.from("certifications").select("id", options)),
      count(supabase.from("cert_categories").select("id", options)),
      count(supabase.from("experience").select("id", options).eq("type", "work")),
      count(supabase.from("messages").select("id", options)),
      count(supabase.from("messages").select("id", options).eq("is_read", false)),
      latest(),
    ]).then(([projectsCount, certificationsCount, certCategoriesCount, experienceCount, messagesCount, unreadMessagesCount, messages]) => {
      if (!active) return;
      setStats({ projectsCount, certificationsCount, certCategoriesCount, experienceCount, messagesCount, unreadMessagesCount });
      setRecentMessages(messages);
      setRefreshedAt(new Date().toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta" }));
      setIsLoading(false);
    });
    return () => { active = false; };
  }, [attempt]);

  const handleExportBackup = async (scope: "content" | "inbox" = "content") => {
    setIsExporting(true);
    try {
      const { tables, rows } = await downloadCmsBackup(userEmail, scope);
      auditLogger.log("Export Backup JSON", "system", `Ekspor ${scope} dari ${tables} tabel (${rows} baris).`);
      toast.success(`Cadangan diunduh. ${tables} tabel dan ${rows} baris.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengunduh cadangan.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={adminLabels.overview}
        description="Jumlah konten portofolio, pesan terbaru, dan pintasan pengelolaan."
        actions={
          <Tooltip label="Muat ulang data" side="bottom">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={refresh}
              disabled={isLoading}
              aria-label="Muat ulang data"
            >
              <RefreshCw className={isLoading ? "animate-spin" : ""} />
            </Button>
          </Tooltip>
        }
      />

      <div role="status" className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        {isLoading ? "Memuat ringkasan…" : <>
          <span>Terakhir diperiksa pukul {refreshedAt} WIB</span>
          {failed && <>
            <span>Data bertanda — gagal dimuat.</span>
            <Button variant="outline" size="sm" onClick={refresh}>Coba lagi</Button>
          </>}
        </>}
      </div>

      {/* KPI Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardKpiCard
          label="Total proyek"
          value={isLoading ? "…" : stats?.projectsCount ?? "—"}
          sublabel="Karya di portofolio"
          icon={FolderKanban}
          tone="blue"
          onClick={() => onNavigate("projects")}
        />
        <DashboardKpiCard
          label="Sertifikat dan lisensi"
          value={isLoading ? "…" : stats?.certificationsCount ?? "—"}
          sublabel={isLoading ? "" : `${stats?.certCategoriesCount ?? "—"} kategori`}
          icon={Award}
          tone="emerald"
          onClick={() => onNavigate("certifications")}
        />
        <DashboardKpiCard
          label="Pesan masuk"
          value={isLoading ? "…" : stats?.messagesCount ?? "—"}
          sublabel={isLoading ? "" : stats?.unreadMessagesCount == null ? "— belum dibaca"
            : `${stats.unreadMessagesCount} belum dibaca`}
          icon={Mail}
          tone={stats?.unreadMessagesCount ? "amber" : "purple"}
          onClick={() => onNavigate("messages")}
        />
        <DashboardKpiCard
          label="Pengalaman kerja"
          value={isLoading ? "…" : stats?.experienceCount ?? "—"}
          sublabel="Pekerjaan dan magang"
          icon={Briefcase}
          tone="rose"
          onClick={() => onNavigate("experience-work")}
        />
      </div>

      {/* Main Grid: Quick Actions & Recent Messages */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="min-w-0 lg:col-span-1">
          <CardHeader className="border-b border-border/70 px-6 py-4">
            <h2 className="text-base font-semibold wrap-anywhere">Aksi cepat</h2>
            <CardDescription className="wrap-anywhere" title="Pintasan pengelolaan konten dan pencadangan data.">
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
                Status sistem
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
              Ekspor konten JSON
            </Button>
            <p className="text-xs text-muted-foreground">Berisi data dan referensi media. Berkas media perlu dicadangkan terpisah.</p>
          </CardContent>
        </Card>

        <Card className="min-w-0 lg:col-span-2 overflow-hidden flex flex-col">
          <CardHeader className="border-b border-border/70 px-6 py-4">
            <h2 className="text-base font-semibold wrap-anywhere">Pesan masuk terbaru</h2>
            <CardDescription className="wrap-anywhere" title="Ringkasan 4 pesan terakhir dari formulir kontak.">
              Ringkasan 4 pesan terakhir dari formulir kontak.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 flex-1">
            {isLoading ? <p className="p-6 text-sm">Memuat pesan…</p>
            : !recentMessages ? <p className="p-6 text-sm">Pesan terbaru gagal dimuat.</p>
            : recentMessages.length === 0 ? (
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
                    className="px-6 py-4 flex items-start justify-between gap-4 wrap-anywhere"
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
                          timeZone: "Asia/Jakarta", day: "2-digit",
                          month: "short",
                        })}
                      </span>
                      {!msg.is_read && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-none text-[11px] font-medium leading-none uppercase tracking-wider bg-amber-500/15 text-amber-900 dark:text-amber-300 border border-amber-500/35">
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
              Buka pesan masuk
              <ChevronRight className="size-4" />
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
