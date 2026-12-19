export interface CertItem {
  title: string;
  image: string;
  link: string;
}

export interface CertCategory {
  id: number | string;
  icon: string;
  name: string;
  description: string;
  items: CertItem[];
}

export interface CertificationItem {
  id?: string;
  category_id: string;
  title: string;
  title_id: string;
  issuer: string;
  issue_month: string;
  issue_year: string;
  expiry_month: string;
  expiry_year: string;
  credential_id: string;
  image_url: string;
  link: string;
  order: number;
}

export interface CertZoomCarouselProps {
  items: CertItem[];
  isDark: boolean;
  viewCertBtnText: string;
}

export interface CertificateCategoryRow {
  id: string;
  name: string;
  name_id: string;
  icon: string;
  description: string;
  description_id: string;
  order: number;
}

export type CertificateRow = CertificationItem & { id: string };
export type CertificateRows = { categories: CertificateCategoryRow[]; certificates: CertificateRow[] };

export interface Certificate extends CertItem {
  id: string;
  categoryId: string;
  issuer?: string;
  issued?: string;
  expires?: string;
  expired?: boolean;
  credentialId?: string;
}

export interface CertificateGroup extends CertCategory {
  id: string;
  items: Certificate[];
}
