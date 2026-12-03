import React, { useState, useEffect } from "react";
import { Sliders, Check, Eye } from "lucide-react";
import { SiteSettings, DEFAULT_SITE_SETTINGS } from "@/src/types/siteSettings";
import { siteSettingsApi } from "@/src/lib/api/siteSettings";
import { toast } from "sonner";
import { PageHeader } from "@/src/components/shared/page-header";
import { StatusBadge } from "@/src/components/shared/status-badge";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/src/components/ui/field";
import { Input } from "@/src/components/ui/input";
import { Textarea } from "@/src/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { Spinner } from "@/src/components/ui/empty";

export default function SiteSettingsManager() {
  const [form, setForm] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    siteSettingsApi.get().then((data) => {
      setForm(data);
      setIsLoading(false);
    });
  }, []);

  const handleSave = async () => {
    setIsSubmitting(true);
    try {
      await siteSettingsApi.update(form);
      toast.success("Pengaturan situs & Hero berhasil diperbarui!");
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal menyimpan pengaturan situs ke database.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <Spinner className="size-8 text-primary" />
        <p className="text-muted-foreground text-xs font-medium">
          Memuat pengaturan situs...
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Site & Hero Settings"
        description="Kustomisasi identitas profil, sapaan bilingual, status ketersediaan kerja, dan tautan media sosial."
        actions={
          <Button
            type="button"
            onClick={handleSave}
            loading={isSubmitting}
            disabled={isSubmitting}
          >
            <Check className="size-4" />
            <span>Simpan Pengaturan</span>
          </Button>
        }
      />

      <Card>
        <CardHeader className="border-b border-border/70 px-6 py-4">
          <div className="flex items-center gap-2">
            <Sliders className="size-4 text-primary shrink-0" />
            <CardTitle className="text-base">Konfigurasi Profil & Hero</CardTitle>
          </div>
          <CardDescription>
            Perubahan di sini akan langsung diterapkan ke bagian Hero dan Navbar halaman utama.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="site-full-name" required>
                  Nama Lengkap
                </FieldLabel>
                <Input
                  id="site-full-name"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Muhamad Izzul Islam"
                />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field>
                  <FieldLabel htmlFor="site-greeting-en">Sapaan (EN)</FieldLabel>
                  <Input
                    id="site-greeting-en"
                    value={form.greeting_en}
                    onChange={(e) =>
                      setForm({ ...form, greeting_en: e.target.value })
                    }
                    placeholder="Hello, I am"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="site-greeting-id">Sapaan (ID)</FieldLabel>
                  <Input
                    id="site-greeting-id"
                    value={form.greeting_id}
                    onChange={(e) =>
                      setForm({ ...form, greeting_id: e.target.value })
                    }
                    placeholder="Halo, saya"
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field>
                  <FieldLabel htmlFor="site-title-en">Gelar Profesi (EN)</FieldLabel>
                  <Input
                    id="site-title-en"
                    value={form.title_en}
                    onChange={(e) => setForm({ ...form, title_en: e.target.value })}
                    placeholder="Tax & Financial Analyst"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="site-title-id">Gelar Profesi (ID)</FieldLabel>
                  <Input
                    id="site-title-id"
                    value={form.title_id}
                    onChange={(e) => setForm({ ...form, title_id: e.target.value })}
                    placeholder="Analis Perpajakan & Keuangan"
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="site-bio-en">Bio Singkat Hero (EN)</FieldLabel>
                <Textarea
                  id="site-bio-en"
                  rows={3}
                  value={form.bio_en}
                  onChange={(e) => setForm({ ...form, bio_en: e.target.value })}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="site-bio-id">Bio Singkat Hero (ID)</FieldLabel>
                <Textarea
                  id="site-bio-id"
                  rows={3}
                  value={form.bio_id}
                  onChange={(e) => setForm({ ...form, bio_id: e.target.value })}
                />
              </Field>
            </FieldGroup>

            <FieldGroup>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field>
                  <FieldLabel htmlFor="site-availability">
                    Status Ketersediaan
                  </FieldLabel>
                  <Select
                    value={form.availability_status}
                    onValueChange={(val) =>
                      setForm({
                        ...form,
                        availability_status: val as SiteSettings["availability_status"],
                      })
                    }
                  >
                    <SelectTrigger id="site-availability">
                      <SelectValue placeholder="Pilih status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="available">
                          Available for Opportunities
                        </SelectItem>
                        <SelectItem value="open_to_collaborations">
                          Open to Collaborations
                        </SelectItem>
                        <SelectItem value="busy">Currently Busy</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <FieldLabel htmlFor="site-badge-text">
                    Teks Badge Status
                  </FieldLabel>
                  <Input
                    id="site-badge-text"
                    value={form.availability_badge_text}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        availability_badge_text: e.target.value,
                      })
                    }
                    placeholder="Available for Opportunities"
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field>
                  <FieldLabel htmlFor="site-email" required>
                    Email Utama
                  </FieldLabel>
                  <Input
                    id="site-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="mizzulislam.id@gmail.com"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="site-whatsapp">
                    Nomor WhatsApp
                  </FieldLabel>
                  <Input
                    id="site-whatsapp"
                    value={form.whatsapp_number}
                    onChange={(e) =>
                      setForm({ ...form, whatsapp_number: e.target.value })
                    }
                    placeholder="+62812..."
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="site-linkedin">URL LinkedIn</FieldLabel>
                <Input
                  id="site-linkedin"
                  value={form.linkedin_url}
                  onChange={(e) =>
                    setForm({ ...form, linkedin_url: e.target.value })
                  }
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="site-github">URL GitHub</FieldLabel>
                <Input
                  id="site-github"
                  value={form.github_url}
                  onChange={(e) => setForm({ ...form, github_url: e.target.value })}
                />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field>
                  <FieldLabel htmlFor="site-instagram">URL Instagram</FieldLabel>
                  <Input
                    id="site-instagram"
                    value={form.instagram_url}
                    onChange={(e) =>
                      setForm({ ...form, instagram_url: e.target.value })
                    }
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="site-resume">Path / URL CV</FieldLabel>
                  <Input
                    id="site-resume"
                    value={form.resume_url}
                    onChange={(e) =>
                      setForm({ ...form, resume_url: e.target.value })
                    }
                  />
                </Field>
              </div>
            </FieldGroup>
          </div>
        </CardContent>
      </Card>

      {/* Live Preview Card */}
      <Card>
        <CardHeader className="border-b border-border/70 px-6 py-4">
          <div className="flex items-center gap-2">
            <Eye className="size-4 text-primary shrink-0" />
            <CardTitle className="text-base">Pratinjau Hero Langsung</CardTitle>
          </div>
          <CardDescription>
            Tampilan ringkas bagaimana teks Hero akan terlihat bagi pengunjung.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6 flex flex-col gap-3">
          <div>
            <StatusBadge
              tone={
                form.availability_status === "busy"
                  ? "warning"
                  : form.availability_status === "open_to_collaborations"
                    ? "info"
                    : "success"
              }
              label={form.availability_badge_text || "Available"}
            />
          </div>
          <p className="text-xs text-muted-foreground">{form.greeting_id}</p>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            {form.full_name}
          </h2>
          <p className="text-sm font-medium text-primary">{form.title_id}</p>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-2xl">
            {form.bio_id}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
