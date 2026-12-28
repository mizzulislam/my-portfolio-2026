export interface Project {
  id?: string;
  revision?: number;
  title: string;
  title_id: string;
  short_title?: string | null;
  short_title_id?: string | null;
  description: string;
  desc_id: string;
  category: string;
  category_id: string;
  image_url: string;
  github_url: string;
  live_url: string;
  tags: string[];
  tags_id: string[];
  order: number;
  detailed_content?: string;
  detailed_content_id?: string;
  gallery_images?: string[];
}

export interface ProjectItem {
  id: number | string;
  title: string;
  shortTitle?: string;
  category: string;
  desc: string;
  details: string[];
  image: string;
  link: string;
}
