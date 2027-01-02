/**
 * Audit Trail Logger Engine
 * Diadopsi dari arsitektur Tax Feyments App untuk transparansi & monitoring aktivitas CMS.
 * Mencatat riwayat aksi seperti create, update, delete, reorder, dan konfigurasi.
 */

export interface AuditLogItem {
  id: string;
  action: string;
  module: "projects" | "certificates" | "experience" | "skills" | "messages" | "about" | "settings" | "system";
  details: string;
  timestamp: string;
  status: "success" | "warning" | "error";
  metadata?: Record<string, any>;
}

const AUDIT_STORAGE_KEY = "portfolio_admin_audit_logs_v1";
const MAX_LOGS = 100;

export const auditLogger = {
  getLogs: (): AuditLogItem[] => {
    try {
      const stored = localStorage.getItem(AUDIT_STORAGE_KEY);
      if (!stored) return [];
      return JSON.parse(stored) as AuditLogItem[];
    } catch {
      return [];
    }
  },

  log: (
    action: string,
    module: AuditLogItem["module"],
    details: string,
    status: AuditLogItem["status"] = "success",
    metadata?: Record<string, any>
  ): AuditLogItem => {
    const newLog: AuditLogItem = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      action,
      module,
      details,
      timestamp: new Date().toISOString(),
      status,
      metadata,
    };

    try {
      const currentLogs = auditLogger.getLogs();
      const updatedLogs = [newLog, ...currentLogs].slice(0, MAX_LOGS);
      localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(updatedLogs));
    } catch (e) {
      console.warn("Gagal menyimpan audit log:", e);
    }

    return newLog;
  },

  clearLogs: (): boolean => {
    try {
      localStorage.removeItem(AUDIT_STORAGE_KEY);
      return true;
    } catch (e) {
      console.warn("Gagal membersihkan audit logs:", e);
      return false;
    }
  },
};
