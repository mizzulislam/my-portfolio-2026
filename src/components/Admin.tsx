import { useState, useEffect } from "react";
import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { User } from "@supabase/supabase-js";
import { motion, AnimatePresence } from "motion/react";
import CertificateManager from "./admin/managers/CertificateManager";
import ExperienceManager from "./admin/managers/ExperienceManager";
import ProjectManager from "./admin/managers/ProjectManager";
import ProjectDetailManager from "./admin/managers/ProjectDetailManager";
import SkillManager from "./admin/managers/SkillManager";
import AboutPhotoManager from "./admin/managers/AboutPhotoManager";
import MessageManager from "./admin/managers/messagemanager";
import OverviewManager from "./admin/managers/OverviewManager";
import SiteSettingsManager from "./admin/managers/SiteSettingsManager";
import SystemManager from "./admin/managers/SystemManager";
import EducationManager from "./admin/managers/EducationManager";
import AdminLayout from "./admin/AdminLayout";
import { User as UserIcon } from "lucide-react";
import { Button } from "./ui/button";
import { Spinner } from "./ui/empty";

export default function Admin() {
  const [user, setUser] = useState<User | null>(null);
  const [activeMenu, setActiveMenu] = useState("overview");
  const [isLoading, setIsLoading] = useState(true);
  const { id: editDetailId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(
        ({
          data: { session },
        }: {
          data: { session: import("@supabase/supabase-js").Session | null };
        }) => {
          setUser(session?.user ?? null);
          setIsLoading(false);
        },
      );
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Spinner className="size-10 text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <div className="size-20 rounded-2xl bg-primary/10 flex items-center justify-center mb-6 border border-primary/20">
          <UserIcon className="text-primary size-9" />
        </div>
        <h1 className="text-2xl font-bold text-foreground mb-2 tracking-tight">
          Access Denied
        </h1>
        <p className="text-muted-foreground text-sm mb-8 max-w-sm leading-relaxed">
          Please login with your administrator credentials to access the panel.
        </p>
        <Button asChild size="lg">
          <a href="/login">Return to Login</a>
        </Button>
      </div>
    );
  }

  return (
    <AdminLayout
      user={user}
      onLogout={handleLogout}
      activeMenu={editDetailId ? "project-detail" : activeMenu}
      setActiveMenu={(menu) => {
        if (editDetailId) {
          navigate("/admin");
        }
        setActiveMenu(menu);
      }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={editDetailId ? `detail-${editDetailId}` : activeMenu}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15, ease: "easeOut" }}
          className="max-w-7xl mx-auto pb-20"
        >
          {editDetailId ? (
            <ProjectDetailManager
              projectId={editDetailId}
              onBack={() => navigate("/admin")}
            />
          ) : (
            <>
              {activeMenu === "overview" && (
                <OverviewManager
                  onNavigate={(menu) => setActiveMenu(menu)}
                  userEmail={user.email}
                />
              )}
              {activeMenu === "projects" && <ProjectManager />}
              {activeMenu === "messages" && <MessageManager />}
              {activeMenu === "certifications" && <CertificateManager />}
              {activeMenu === "education" && <EducationManager />}
              {activeMenu === "experience" && <ExperienceManager />}
              {activeMenu === "skills" && <SkillManager />}
              {activeMenu === "about" && <AboutPhotoManager />}
              {activeMenu === "settings" && <SiteSettingsManager />}
              {activeMenu === "system" && <SystemManager userEmail={user.email} />}
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </AdminLayout>
  );
}
