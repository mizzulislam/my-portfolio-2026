export interface EducationItem {
  id?: string;
  institution: string;
  institution_id?: string;
  degree: string;
  degree_id?: string;
  period: string;
  period_id?: string;
  gpa: string;
  logo: string;
  details: string[];
  details_id?: string[];
  courses: string[];
  courses_id?: string[];
  order?: number;
}
