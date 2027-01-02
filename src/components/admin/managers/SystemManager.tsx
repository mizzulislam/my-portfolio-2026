import { adminLabels } from "../adminLabels";
import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  Activity,
  Download,
  Trash2,
  RefreshCw,
  Database,
  Server,
} from "lucide-react";
import { auditLogger, AuditLogItem } from "@/src/lib/auditLogger";
import { CMS_DATABASE_PING_EVENT, downloadCmsBackup, getRecentCmsAuditEvents, measureDatabaseLatency } from "@/src/lib/api/cmsMaintenance";
import { toast } from "sonner";
import { PageHeader } from "@/src/components/shared/page-header";
import { DashboardKpiCard } from "@/src/components/shared/kpi-card";
import { StatusBadge } from "@/src/components/shared/status-badge";
import { ConfirmActionDialog } from "@/src/components/shared/confirm-dialog";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/src/components/ui/card";
import { AdminListFilter, AdminListSearch, matchesListSearch } from "../AdminListControls";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/src/components/ui/table";
import { Empty } from "@/src/components/ui/empty";

interface SystemManagerProps {
  userEmail?: string;
}

const auditModules = [
  { value: "all", label: "Semua modul" },
  { value: "projects", label: "Projects" },
  { value: "certificates", label: "Certificates" },
  { value: "experience", label: "Experience" },
  { value: "skills", label: "Skills" },
  { value: "about", label: "About Photos" },
  { value: "messages", label: "Messages" },
  { value: "settings", label: "Site Settings" },
  { value: "system", label: "System" },
];

export default function SystemManager({ userEmail }: SystemManagerProps) {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [databaseEvents, setDatabaseEvents] = useState<Awaited<ReturnType<typeof getRecentCmsAuditEvents>> | null>(null);
  const [auditLoadFailed, setAuditLoadFailed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedModule, setSelectedModule] = useState<string>("all");
  const [exporting, setExporting] = useState<"content" | "inbox" | null>(null);
  const [isPinging, setIsPinging] = useState(false);
  const [dbLatency, setDbLatency] = useState<number | null>(null);
  const [dbStatus, setDbStatus] = useState<"checking" | "connected" | "error">("checking");
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const loadLogs = () => {
    setLogs(auditLogger.getLogs());
  };

  const loadDatabaseEvents = async () => {
    setAuditLoadFailed(false);
    try {
      setDatabaseEvents(await getRecentCmsAuditEvents());
    } catch {
      setAuditLoadFailed(true);
    }
  };

  const pingDatabase = async (showFeedback = false) => {
    setIsPinging(true);
    const latency = await measureDatabaseLatency();
    setDbLatency(latency);
    setDbStatus(latency === null ? "error" : "connected");
    window.dispatchEvent(new CustomEvent(CMS_DATABASE_PING_EVENT, { detail: latency }));
    setIsPinging(false);
    if (!showFeedback) return;
    if (latency === null) toast.error("Gagal terhubung ke database Supabase.");
    else toast.success(`Supabase responsif (${latency} ms).`);
  };

  useEffect(() => {
    loadLogs();
    void loadDatabaseEvents();
    void pingDatabase();
  }, []);

  const handleConfirmClearLogs = () => {
    if (!auditLogger.clearLogs()) {
      toast.error("Riwayat di perangkat ini gagal dihapus. Periksa izin penyimpanan browser.");
      return;
    }
    loadLogs();
    toast.success("Riwayat di perangkat ini berhasil dihapus.");
  };

  const handleExportBackup = async (scope: "content" | "inbox" = "content") => {
    if (exporting) return;
    if (scope === "inbox" && !window.confirm("Berkas akan berisi nama, alamat email, dan isi pesan pengunjung. Simpan di lokasi pribadi. Unduh seluruh pesan masuk?")) return;
    setExporting(scope);
    try {
      const { tables, rows } = await downloadCmsBackup(userEmail, scope);
      auditLogger.log("Export Backup JSON", "system", `Ekspor ${scope} dari ${tables} tabel (${rows} baris).`);
      loadLogs();
      toast.success(`Cadangan diunduh. ${tables} tabel dan ${rows} baris.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengekspor data backup.");
    } finally {
      setExporting(null);
    }
  };

  const query = searchQuery.trim().toLocaleLowerCase();
  const filteredLogs = logs.filter((log) =>
    (selectedModule === "all" || log.module === selectedModule) &&
    (!query || matchesListSearch(query, log.action, log.details, log.module, log.status)),
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={adminLabels.system}
        description="Pemantauan koneksi database Supabase, pencadangan data, dan riwayat aktivitas administrator."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => void pingDatabase(true)}
              loading={isPinging}
            >
              <RefreshCw className="size-4" />
              <span>Cek Koneksi</span>
            </Button>
            <Button
              type="button"
              onClick={() => void handleExportBackup()}
              loading={exporting === "content"} disabled={!!exporting}
            >
              <Download className="size-4" />
              <span>Ekspor konten JSON</span>
            </Button>
            <Button variant="outline" onClick={() => void handleExportBackup("inbox")} disabled={!!exporting} loading={exporting === "inbox"}>
              <Download className="size-4" />
              <span>Ekspor pesan JSON</span>
            </Button>
          </>
        }
      />

      <p className="text-sm text-muted-foreground" role="status">
        {exporting ? exporting === "inbox" ? "Menyiapkan ekspor pesan…" : "Menyiapkan ekspor konten…"
          : "Ekspor konten mencakup data dan referensi media. Cadangkan berkas media secara terpisah. Ekspor pesan berisi data pribadi pengunjung."}
      </p>
      {/* System Diagnostics KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <DashboardKpiCard
          label="Status Database"
          value={isPinging || dbStatus === "checking" ? "Memeriksa" : dbStatus === "connected" ? "Terhubung" : "Gangguan"}
          sublabel={
            dbLatency !== null ? `Latensi ${dbLatency} ms` : dbStatus === "error" ? "Permintaan gagal" : "Menunggu respons"
          }
          icon={Database}
          tone={isPinging || dbStatus === "checking" ? "amber" : dbStatus === "connected" ? "emerald" : "rose"}
        />
        <DashboardKpiCard
          label="Sesi Administrator"
          value="Aktif"
          sublabel={userEmail || "Authenticated Admin"}
          icon={ShieldCheck}
          tone="blue"
        />
        <DashboardKpiCard
          label="Total Log Aktivitas"
          value={logs.length}
          sublabel="Maksimal 100 entri lokal"
          icon={Activity}
          tone="purple"
        />
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="px-6 py-4">
          <h2 className="text-base font-semibold wrap-anywhere">Riwayat perubahan di database</h2>
          <CardDescription>50 perubahan terbaru pada konten CMS dan pesan masuk.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {auditLoadFailed ? (
            <div role="status" className="flex flex-wrap items-center gap-3 px-6 py-4 text-sm">
              <span>Riwayat database gagal dimuat.</span>
              <Button variant="outline" size="sm" onClick={() => void loadDatabaseEvents()}>Coba lagi</Button>
            </div>
          ) : !databaseEvents?.length ? (
            <p role="status" className="px-6 py-4 text-sm text-muted-foreground">
              {databaseEvents ? "Belum ada perubahan tercatat." : "Memuat riwayat database…"}
            </p>
          ) : (
            <Table scrollLabel="Riwayat perubahan di database">
              <TableHeader>
                <TableRow>
                  <TableHead>Waktu</TableHead>
                  <TableHead>Tabel</TableHead>
                  <TableHead>Aksi</TableHead>
                  <TableHead>ID akun</TableHead>
                  <TableHead>ID data</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {databaseEvents.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell>{new Date(event.occurred_at).toLocaleString("id-ID")}</TableCell>
                    <TableCell>{event.table_name}</TableCell>
                    <TableCell>{event.operation}</TableCell>
                    <TableCell className="font-mono text-xs">{event.actor_id || "Sistem"}</TableCell>
                    <TableCell className="font-mono text-xs">{event.row_id || "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader className="px-6 py-4 border-b border-border/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <Server className="size-4 text-primary shrink-0" />
              <h2 className="text-base font-semibold wrap-anywhere">Riwayat aktivitas di perangkat ini</h2>
            </div>
            <CardDescription>
              Catatan aktivitas CMS dari browser ini.
            </CardDescription>
          </div>

          <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
            <AdminListSearch label="Cari aktivitas CMS" value={searchQuery} onChange={setSearchQuery} className="sm:min-w-40" />
            <AdminListFilter label="Filter modul" heading="Modul" options={auditModules} value={selectedModule} onChange={setSelectedModule} />

            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => setConfirmClearOpen(true)}
              disabled={logs.length === 0}
            >
              <Trash2 className="size-3.5" />
              <span>Bersihkan Log Lokal</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Table scrollLabel="Riwayat aktivitas di perangkat ini">
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6 text-left">Aksi</TableHead>
                <TableHead>Modul</TableHead>
                <TableHead className="text-left">Detail</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-6">Waktu</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="p-0 border-t border-dashed border-border/70 bg-muted/10">
                    <Empty
                      icon={Activity}
                      title={logs.length ? "Aktivitas tidak ditemukan" : "Belum ada log aktivitas"}
                      description={logs.length ? "Ubah kata kunci atau filter modul." : "Aktivitas yang dicatat CMS pada perangkat ini akan muncul di sini."}
                    />
                  </TableCell>
                </TableRow>
              ) : (
                filteredLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="pl-6 font-semibold text-foreground whitespace-nowrap">
                      {log.action}
                    </TableCell>
                    <TableCell className="text-center">
                      <StatusBadge tone="secondary" label={log.module} />
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-md">
                      {log.details}
                    </TableCell>
                    <TableCell className="text-center">
                      <StatusBadge
                        tone={
                          log.status === "warning"
                            ? "warning"
                            : log.status === "error"
                              ? "destructive"
                              : "success"
                        }
                        label={
                          log.status === "warning"
                            ? "Peringatan"
                            : log.status === "error"
                              ? "Error"
                              : "Sukses"
                        }
                      />
                    </TableCell>
                    <TableCell className="pr-6 text-center text-muted-foreground tabular-nums whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <ConfirmActionDialog
        open={confirmClearOpen}
        onOpenChange={setConfirmClearOpen}
        title="Hapus riwayat di perangkat ini?"
        description="Seluruh catatan aktivitas CMS di browser ini akan dihapus. Tindakan ini tidak dapat dibatalkan."
        confirmLabel="Ya, Bersihkan"
        destructive
        onConfirm={handleConfirmClearLogs}
      />
    </div>
  );
}
