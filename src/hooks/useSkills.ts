import { useState, useEffect } from "react";
import { skillsApi } from "@/src/lib/api/skills";
import type { SoftSkillDB, HardSkillDB, TechnicalSkillDB } from "@/src/types";

export function useSkills() {
  const [softSkills, setSoftSkills] = useState<SoftSkillDB[]>([]);
  const [hardSkills, setHardSkills] = useState<HardSkillDB[]>([]);
  const [technicalSkills, setTechnicalSkills] = useState<TechnicalSkillDB[]>(
    [],
  );
  const [isLoading, setIsLoading] = useState(true);
  const [errors, setErrors] = useState({ soft: false, hard: false, technical: false });

  const fetchAllSkills = async () => {
    setIsLoading(true);
    const [soft, hard, technical] = await Promise.allSettled([
      skillsApi.getSoftSkills(),
      skillsApi.getHardSkills(),
      skillsApi.getTechnicalSkills(),
    ]);
    if (soft.status === "fulfilled") setSoftSkills(soft.value);
    if (hard.status === "fulfilled") setHardSkills(hard.value);
    if (technical.status === "fulfilled") setTechnicalSkills(technical.value);
    setErrors({
      soft: soft.status === "rejected",
      hard: hard.status === "rejected",
      technical: technical.status === "rejected",
    });
    setIsLoading(false);
  };

  useEffect(() => {
    fetchAllSkills();
  }, []);

  return {
    softSkills,
    setSoftSkills,
    hardSkills,
    setHardSkills,
    technicalSkills,
    setTechnicalSkills,
    isLoading,
    errors,
    fetchAllSkills,
  };
}
