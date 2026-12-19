import { Award, FileBadge, Medal, Star, Trophy, Users, Zap } from "lucide-react";

export const CATEGORY_ICON_OPTIONS = [
  { name: "Trophy", label: "Trophy", icon: Trophy },
  { name: "Medal", label: "Medal", icon: Medal },
  { name: "Award", label: "Award", icon: Award },
  { name: "FileBadge", label: "File Badge", icon: FileBadge },
  { name: "Users", label: "Community / Users", icon: Users },
  { name: "Star", label: "Star / Excellence", icon: Star },
  { name: "Zap", label: "Technical / Zap", icon: Zap },
];

export function categoryIcon(name = "") {
  const clean = name.replace(/^[^\w]+/, "").trim();
  return CATEGORY_ICON_OPTIONS.find(option => option.name === clean)?.icon ?? Award;
}
