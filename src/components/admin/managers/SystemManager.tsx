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
import { supabase } from "@/src/lib/supabase";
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
  CardTitle,
} from "@/src/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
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

export default function SystemManager({ userEmail }: SystemManagerProps) {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [selectedModule, setSelectedModule] = useState<string>("all");
  const [isExporting, setIsExporting] = useState(false);
  const [isPinging, setIsPinging] = useState(false);
  const [dbLatency, setDbLatency] = useState<number | null>(null);
  const [dbStatus, setDbStatus] = useState<"connected" | "error">("connected");
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const loadLogs = () => {
    setLogs(auditLogger.getLogs());
  };

  const pingDatabase = async () => {
    setIsPinging(true);
    const start = performance.now();
    try {
      const { error } = await supabase
        .from("projects")
        .select("id", { count: "exact", head: true });
      const duration = Math.round(performance.now() - start);
      if (error) throw error;
      setDbLatency(duration);
      setDbStatus("connected");
      toast.success(`Supabase responsif: ${duration} ms`);
    } catch {
      setDbStatus("error");
      toast.error("Gagal terhubung ke database Supabase.");
    } finally {
      setIsPinging(false);
    }
  };

  useEffect(() => {
    loadLogs();
    pingDatabase();
  }, []);

  const handleConfirmClearLogs = () => {
    auditLogger.clearLogs();
    loadLogs();
    toast.success("Riwayat audit log berhasil dibersihkan.");
  };

  const handleExportBackup = async () => {
    setIsExporting(true);
    try {
      const [
        projects,
        certs,
        categories,
        experiences,
        education,
        skills,
        photos,
        messages,
      ] = await Promise.all([
        supabase.from("projects").select("*").limit(500),
        supabase.from("certifications").select("*").limit(500),
        supabase.from("cert_categories").select("*").limit(100),
        supabase.from("experience").select("*").limit(200),
        supabase.from("education").select("*").limit(100),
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
          education: education.data || [],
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
      a.download = `portfolio-full-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      auditLogger.log(
        "Full Database Export (JSON)",
        "system",
        "Mengunduh salinan cadangan penuh seluruh tabel database portfolio.",
      );
      loadLogs();
      toast.success("Salinan cadangan penuh (.json) berhasil diunduh!");
    } catch {
      toast.error("Gagal mengekspor data backup.");
    } finally {
      setIsExporting(false);
    }
  };

  const filteredLogs =
    selectedModule === "all"
      ? logs
      : logs.filter((l) => l.module === selectedModule);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="System Health & Audit Trail"
        description="Pemantauan koneksi database Supabase, pencadangan data, dan riwayat aktivitas administrator."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={pingDatabase}
              loading={isPinging}
            >
              <RefreshCw className="size-4" />
              <span>Cek Koneksi</span>
            </Button>
            <Button
              type="button"
              onClick={handleExportBackup}
              loading={isExporting}
            >
              <Download className="size-4" />
              <span>Export Backup JSON</span>
            </Button>
          </>
        }
      />

      {/* System Diagnostics KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <DashboardKpiCard
          label="Status Database"
          value={dbStatus === "connected" ? "Terhubung" : "Gangguan"}
          sublabel={
            dbLatency !== null ? `Latensi ${dbLatency} ms` : "Memeriksa..."
          }
          icon={Database}
          tone={dbStatus === "connected" ? "emerald" : "rose"}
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

      {/* Audit Trail Table Card */}
      <Card className="overflow-hidden">
        <CardHeader className="px-6 py-4 border-b border-border/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <Server className="size-4 text-primary shrink-0" />
              <CardTitle className="text-base">Riwayat Audit Aktivitas</CardTitle>
            </div>
            <CardDescription>
              Catatan kronologis perubahan data di seluruh modul CMS.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="w-44">
              <Select
                value={selectedModule}
                onValueChange={setSelectedModule}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Filter modul" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">Semua Modul</SelectItem>
                    <SelectItem value="projects">Projects</SelectItem>
                    <SelectItem value="certificates">Certificates</SelectItem>
                    <SelectItem value="experience">Experience</SelectItem>
                    <SelectItem value="skills">Skills</SelectItem>
                    <SelectItem value="about">About Photos</SelectItem>
                    <SelectItem value="messages">Messages</SelectItem>
                    <SelectItem value="settings">Site Settings</SelectItem>
                    <SelectItem value="system">System</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => setConfirmClearOpen(true)}
              disabled={logs.length === 0}
            >
              <Trash2 className="size-3.5" />
              <span>Bersihkan Log</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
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
                      title="Belum ada log aktivitas"
                      description="Setiap aksi tambah, ubah, atau hapus data di CMS akan tercatat otomatis di sini."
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
        title="Hapus Riwayat Audit Log?"
        description="Apakah Anda yakin ingin menghapus seluruh catatan riwayat audit log aktivitas ini? Tindakan ini tidak dapat dibatalkan."
        confirmLabel="Ya, Bersihkan"
        destructive
        onConfirm={handleConfirmClearLogs}
      />
    </div>
  );
}
