import type { CertificateCategoryRow, CertificateRow } from "../../types/certification";
import type { Project } from "../../types/project";
import type { HardSkillDB, SoftSkillDB, TechnicalSkillDB } from "../../types/skill";
import { readProjectContent } from "../../features/projects/projectContent";

interface RowTypes {
  projects: Project;
  certifications: CertificateRow;
  cert_categories: CertificateCategoryRow;
  skills: TechnicalSkillDB;
  hard_skills: HardSkillDB;
  soft_skills: SoftSkillDB;
}
export type PortfolioTable = keyof RowTypes;
export type PortfolioRow<T extends PortfolioTable> = RowTypes[T];

const isId = (value: unknown) => (typeof value === "string" && value.trim() !== "") || Number.isSafeInteger(value);
const textList = (value: unknown) => Array.isArray(value) && value.every(item => typeof item === "string");

export function validateProjectDocuments(row: { detailed_content?: unknown; detailed_content_id?: unknown }) {
  for (const value of [row.detailed_content, row.detailed_content_id]) {
    if (value == null) continue;
    if (typeof value !== "string") throw new Error("Dokumen proyek tidak valid.");
    readProjectContent(value);
  }
}

function validRow<T extends PortfolioTable>(table: T, value: unknown): value is PortfolioRow<T> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const row = value as Record<string, unknown>;
  if (!isId(row.id) || (row.order != null && !Number.isSafeInteger(row.order))) return false;
  const primary = table === "projects" || table === "certifications" ? row.title : row.name;
  if (typeof primary !== "string") return false;
  if (table === "certifications" && !isId(row.category_id)) return false;
  for (const [key, field] of Object.entries(row)) {
    if (field == null || key === "id" || key === "order") continue;
    if (key === "revision") {
      if (!Number.isSafeInteger(field) || Number(field) < 1) return false;
    } else if (["tags", "tags_id", "gallery_images"].includes(key)) {
      if (!textList(field)) return false;
    } else if (table === "certifications" && ["issue_year", "expiry_year", "category_id"].includes(key)) {
      if (typeof field !== "string" && !Number.isSafeInteger(field)) return false;
    } else if (typeof field !== "string") return false;
  }
  if (table === "projects") validateProjectDocuments(row);
  return true;
}

export function parsePortfolioRows<T extends PortfolioTable>(table: T, data: unknown): PortfolioRow<T>[] {
  if (!Array.isArray(data)) throw new Error("Daftar " + table + " tidak valid.");
  const rows: PortfolioRow<T>[] = [];
  for (const row of data) {
    if (!validRow(table, row)) throw new Error("Data " + table + " tidak valid.");
    rows.push(row);
  }
  return rows;
}
