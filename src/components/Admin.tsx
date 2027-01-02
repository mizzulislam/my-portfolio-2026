import { toast } from "sonner";
import { lazy, Suspense, useState, useEffect, useLayoutEffect } from "react";
import React from "react";
import { Link, useParams, useNavigate, useMatch } from "react-router-dom";
import { supabase } from "../lib/supabase";
import type { User } from "@supabase/supabase-js";
import { cmsAdminRoleMessage, hasPortfolioAdminAccess } from "../lib/adminAccess";
import { motion, AnimatePresence } from "motion/react";
import AdminLayout, { type AdminBreadcrumbSubPage } from "./admin/AdminLayout";
import { DraftGuard, useDraftRegistry } from "./admin/useDraftGuard";
import { LandingDrafts, useLandingDrafts } from "./admin/landingDrafts";
import { AccessPanel } from "./admin/AccessPanel";
import { Button } from "./ui/button";
import { Spinner } from "./ui/empty";
import { isSiteEditorMode } from "./admin/managers/siteEditorScope";
import { useDocumentSeo, SITE_NAME } from "@/src/lib/seo";
import type { PortfolioMode } from "@/src/types/portfolioMode";

const LandingEditor = lazy(() => import("./admin/managers/LandingEditor"));
const CertificateManager = lazy(() => import("./admin/managers/CertificateManager"));
const ExperienceManager = lazy(() => import("./admin/managers/ExperienceManager"));
const ProjectManager = lazy(() => import("./admin/managers/ProjectManager"));
const ProjectDetailManager = lazy(() => import("./admin/managers/ProjectDetailManager"));
const ProjectPrototypePage = lazy(() => import("../features/projects/ProjectPrototypePage"));
const SkillManager = lazy(() => import("./admin/managers/SkillManager"));
const AboutPhotoManager = lazy(() => import("./admin/managers/AboutPhotoManager"));
const MessageManager = lazy(() => import("./admin/managers/messagemanager"));
const OverviewManager = lazy(() => import("./admin/managers/OverviewManager"));
const SiteSettingsManager = lazy(() => import("./admin/managers/SiteSettingsManager"));
const SystemManager = lazy(() => import("./admin/managers/SystemManager"));
const EducationManager = lazy(() => import("./admin/managers/EducationManager"));
const PORTFOLIO_MODE_KEY = "portfolio_cms_mode";

const accessMessages = {
  anonymous: { title: "Login diperlukan", message: "Masuk dengan akun administrator untuk membuka CMS." },
  forbidden: { title: "Izin administrator belum aktif", message: cmsAdminRoleMessage },
  unavailable: { title: "Izin CMS belum bisa diperiksa", message: "Layanan autentikasi belum bisa memverifikasi akun Anda. Silakan coba lagi." },
};

type AccessState =
  | { status: "checking" | keyof typeof accessMessages }
  | { status: "ready"; user: User };

export default function Admin() {
  const [access, setAccess] = useState<AccessState>({ status: "checking" });
  const [accessAttempt, setAccessAttempt] = useState(0);
  const { registry, canLeave } = useDraftRegistry(access.status === "ready" ? access.user.id : undefined);
  const drafts = useLandingDrafts(access.status === "ready" ? access.user.id : undefined);
  const [activeMenu, setActiveMenu] = useState("overview");
  const [portfolioMode, setPortfolioMode] = useState<PortfolioMode>(() => {
    try {
      if (localStorage.getItem(PORTFOLIO_MODE_KEY) === "creator") return "creator";
    } catch {}
    return "analyst";
  });
  const [hasVisitedSettings, setHasVisitedSettings] = useState(false);
  const [subPage, setSubPage] = useState<AdminBreadcrumbSubPage | null>(null);
  const { id: editDetailId } = useParams<{ id: string }>();
  const previewMatch = useMatch("/admin/projects/preview/:id");
  const previewProjectId = previewMatch?.params?.id;
  const navigate = useNavigate();

  useDocumentSeo({
    title: `Admin CMS — ${SITE_NAME}`,
    description: `Panel manajemen konten portofolio ${SITE_NAME}.`,
    path: "/admin",
    noindex: true,
  });

  useEffect(() => {
    let active = true;
    let verifiedId: string | undefined;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "SIGNED_OUT") {
        active = false;
        setAccess({ status: "anonymous" });
      } else if (session && verifiedId && session.user.id !== verifiedId) {
        active = false;
        setAccess({ status: "checking" });
        setAccessAttempt(n => n + 1);
      } else if (event === "TOKEN_REFRESHED" && session && !hasPortfolioAdminAccess(session.user)) {
        active = false;
        setAccess({ status: "forbidden" });
      }
    });
    void supabase.auth.getUser().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setAccess({ status: error.name === "AuthSessionMissingError" ? "anonymous" : "unavailable" });
      } else if (!data.user) {
        setAccess({ status: "anonymous" });
      } else if (hasPortfolioAdminAccess(data.user)) {
        verifiedId = data.user.id;
        setAccess({ status: "ready", user: data.user });
      } else {
        setAccess({ status: "forbidden" });
      }
    }, () => {
      if (active) setAccess({ status: "unavailable" });
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [accessAttempt]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.cmsMode = portfolioMode;
    return () => { delete root.dataset.cmsMode; };
  }, [portfolioMode]);

  const handleLogout = async () => {
    if (!canLeave(true, drafts.size > 0)) return;
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      navigate("/login", { replace: true });
    } catch {
      toast.error("Keluar dari CMS belum terkonfirmasi. Periksa koneksi lalu coba lagi.");
    }
  };

  if (access.status === "checking") {
    return (
      <div role="status" className="min-h-screen bg-background flex items-center justify-center gap-3">
        <Spinner className="size-10 text-primary" /> Memeriksa akses CMS…
      </div>
    );
  }

  if (access.status !== "ready") {
    const { title, message } = accessMessages[access.status];
    return (
      <AccessPanel title={title}>
        <p className="text-muted-foreground text-sm mb-6 text-center leading-relaxed">
          {message}
        </p>
        {access.status === "unavailable" ? (
          <Button className="w-full" size="lg" onClick={() => {
            setAccess({ status: "checking" });
            setAccessAttempt((attempt) => attempt + 1);
          }}>
            Coba lagi
          </Button>
        ) : (
          <Button className="w-full" asChild size="lg">
            <Link to="/login">Kembali ke login</Link>
          </Button>
        )}
      </AccessPanel>
    );
  }

  const { user } = access;
  const handlePortfolioModeChange = (mode: PortfolioMode) => {
    setPortfolioMode(mode);
    try { localStorage.setItem(PORTFOLIO_MODE_KEY, mode); } catch {}
  };
  const editorMode = !editDetailId && isSiteEditorMode(activeMenu) ? activeMenu : null;
  const handleMenuChange = (menu: string) => {
    const targetMenu = menu === "education" ? "education-formal" : menu;
    if (targetMenu !== activeMenu && !canLeave()) return;
    if (isSiteEditorMode(menu)) {
      setHasVisitedSettings(true);
    }
    if (editDetailId) navigate("/admin");
    if (targetMenu === activeMenu && subPage) {
      subPage.onBack();
      return;
    }
    setSubPage(null);
    setActiveMenu(targetMenu);
  };

  const loadingPanel = <div className="flex justify-center py-20" role="status" aria-label="Memuat halaman CMS"><Spinner /></div>;

  if (previewProjectId) {
    return (
      <Suspense fallback={<div className="min-h-dvh flex items-center justify-center bg-black"><Spinner className="size-8 text-primary" /></div>}>
        <ProjectPrototypePage
          key={previewProjectId}
          projectId={previewProjectId}
          onOpenEditor={() => navigate(`/admin/projects/edit-detail/${previewProjectId}`)}
        />
      </Suspense>
    );
  }

  if (editDetailId) {
    return (
      <Suspense fallback={<div className="min-h-dvh flex items-center justify-center bg-background"><Spinner className="size-8 text-primary" /></div>}>
        <ProjectDetailManager
          key={editDetailId}
          projectId={editDetailId}
          onBack={() => handleMenuChange("projects")}
        />
      </Suspense>
    );
  }

  return (
    <DraftGuard.Provider value={registry} key={user.id}>
    <LandingDrafts.Provider value={drafts}>
    <AdminLayout
      user={user}
      onLogout={handleLogout}
      activeMenu={editDetailId ? "project-detail" : activeMenu}
      setActiveMenu={handleMenuChange}
      portfolioMode={portfolioMode}
      onPortfolioModeChange={handlePortfolioModeChange}
      subPage={subPage}
    >
      {hasVisitedSettings && (
        <div hidden={!editorMode} className="max-w-7xl mx-auto pb-20">
          <Suspense fallback={loadingPanel}>
            <SiteSettingsManager mode={editorMode ?? "settings"} portfolioMode={portfolioMode} />
          </Suspense>
        </div>
      )}
      <div hidden={Boolean(editorMode)}>
      <AnimatePresence mode="wait">
        {!editorMode && (
        <motion.div
          key={editDetailId ? `detail-${editDetailId}` : activeMenu}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15, ease: "easeOut" }}
          className="max-w-7xl mx-auto pb-20"
        >
          <Suspense fallback={loadingPanel}>
            <>
              {activeMenu === "overview" && (
                <OverviewManager
                  onNavigate={handleMenuChange}
                  userEmail={user.email}
                />
              )}
              {activeMenu === "projects" && <ProjectManager />}
              {(activeMenu === "contact" || activeMenu === "footer") && <LandingEditor section={activeMenu} />}
              {activeMenu === "messages" && <MessageManager onDetailChange={setSubPage} />}
              {activeMenu === "certifications" && <CertificateManager />}
              {activeMenu === "education-formal" && <EducationManager kind="formal" />}
              {activeMenu === "education-nonformal" && <EducationManager kind="nonformal" />}
              {activeMenu === "experience-work" && <ExperienceManager type="work" onOpenDesk={() => handleMenuChange("experience")} />}
              {activeMenu === "experience-org" && <ExperienceManager type="org" onOpenDesk={() => handleMenuChange("experience")} />}
              {activeMenu === "skills" && <SkillManager />}
              {activeMenu === "about" && <AboutPhotoManager />}
              {activeMenu === "system" && <SystemManager userEmail={user.email} />}
            </>
          </Suspense>
        </motion.div>
        )}
      </AnimatePresence>
      </div>
    </AdminLayout>
    </LandingDrafts.Provider>
    </DraftGuard.Provider>
  );
}
