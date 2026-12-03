"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DeleteAccountDialog } from "@/components/profile/form/DeleteAccountDialog";
import { EntryEditor } from "@/components/profile/form/EntryEditor";
import {
  Chip,
  ErrorText,
  FormSection,
  SelectField,
  TextField,
} from "@/components/profile/form/fields";
import { TagPicker } from "@/components/profile/form/TagPicker";
import {
  changedFields,
  serverErrors,
  toFormValues,
  validate,
  type FormErrors,
  type FormValues,
} from "@/components/profile/form/validation";
import { showToast } from "@/components/profile/Toast";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import {
  ANGKATAN_MAX,
  ANGKATAN_MIN,
  ApiError,
  updateProfile,
  type Faculty,
  type Me,
} from "@/lib/profile";
import { cn } from "@/lib/utils";

// Pilihan cepat dari desain. API belum punya daftar master untuk ketiganya.
const ROLES = [
  "UI/UX Designer",
  "Frontend Developer",
  "Backend Developer",
  "Data Analyst",
  "Business Analyst",
  "Penulis / Peneliti",
  "Presenter",
];
const SKILLS = [
  "Figma", "User Research", "Prototyping", "Wireframing", "HTML & CSS", "React",
  "Copywriting", "Canva", "Python", "SQL", "Public Speaking", "Riset Pasar",
];
const INTERESTS = [
  "Hackathon", "Desain Produk", "Business Case", "Karya Tulis", "Debat",
  "Business Plan", "Esai", "Desain Grafis", "Startup",
];
const MAX_SKILLS = 10;
const MAX_INTERESTS = 20;

const YEARS = Array.from({ length: ANGKATAN_MAX - ANGKATAN_MIN + 1 }, (_, i) => String(ANGKATAN_MAX - i));

export function ProfileForm({ me, faculties }: { me: Me; faculties: Faculty[] }) {
  const { refreshUser } = useAuth();
  const router = useRouter();
  const [saved, setSaved] = useState(() => toFormValues(me));
  const [values, setValues] = useState(saved);
  const [errors, setErrors] = useState<FormErrors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [openEditors, setOpenEditors] = useState({ projects: false, certificates: false });
  const summaryRef = useRef<HTMLDivElement>(null);

  function set<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setFailure(null);
  }

  // replace: tombol "kembali" di browser tidak membuka form yang sudah disimpan.
  function backToProfile(message: string) {
    showToast(message);
    router.replace("/profil");
  }

  const errorCount = Object.values(errors).filter(Boolean).length;
  const summary =
    failure ?? (errorCount > 0 ? `Periksa ${errorCount} kolom yang ditandai di bawah.` : null);

  useEffect(() => {
    if (summary) summaryRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [summary]);

  const programs = faculties.find((f) => String(f.id) === values.facultyId)?.programs ?? [];
  const years = values.angkatan && !YEARS.includes(values.angkatan) ? [...YEARS, values.angkatan] : YEARS;
  const roles = saved.mainRole && !ROLES.includes(saved.mainRole) ? [...ROLES, saved.mainRole] : ROLES;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    showToast(null);

    if (openEditors.projects || openEditors.certificates) {
      const noun = openEditors.projects ? "proyek" : "sertifikat";
      setFailure(`Selesaikan atau batalkan isian ${noun} yang sedang dibuka.`);
      return;
    }

    const found = validate(values, faculties.length > 0);
    setErrors(found);
    setFailure(null);
    if (Object.keys(found).length > 0) return;

    const input = changedFields(saved, values);
    if (Object.keys(input).length === 0) {
      backToProfile("Tidak ada perubahan untuk disimpan.");
      return;
    }

    setSaving(true);
    try {
      const next = toFormValues(await updateProfile(input));
      setSaved(next);
      setValues(next);
      void refreshUser();
      backToProfile("Profil tersimpan.");
    } catch (error) {
      const fields = error instanceof ApiError ? serverErrors(error.fields, values) : {};
      setErrors(fields);
      if (Object.keys(fields).length === 0) {
        setFailure(
          error instanceof ApiError && error.status < 500
            ? error.message
            : "Server tidak bisa dihubungi. Isianmu masih ada, coba simpan lagi.",
        );
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
        {summary && (
          <div ref={summaryRef} role="alert" className="rounded-2xl border border-destructive/30 bg-red-50 p-6 text-sm">
            <p className="font-semibold text-destructive">Belum bisa disimpan</p>
            <p className="font-normal text-destructive">{summary}</p>
          </div>
        )}

        <FormSection title="Data akademik">
          <div className="grid gap-4 md:grid-cols-3">
            <SelectField
              label="Fakultas"
              required
              value={values.facultyId}
              error={errors.facultyId}
              onChange={(event) => {
                set("facultyId", event.target.value);
                set("studyProgramId", "");
              }}
            >
              <option value="">Pilih fakultas</option>
              {faculties.map((faculty) => (
                <option key={faculty.id} value={faculty.id}>
                  {faculty.name}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Program studi"
              required
              value={values.studyProgramId}
              error={errors.studyProgramId}
              disabled={!values.facultyId}
              onChange={(event) => set("studyProgramId", event.target.value)}
            >
              <option value="">{values.facultyId ? "Pilih program studi" : "Pilih fakultas dulu"}</option>
              {programs.map((program) => (
                <option key={program.id} value={program.id}>
                  {program.level} {program.name}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Angkatan"
              required
              value={values.angkatan}
              error={errors.angkatan}
              onChange={(event) => set("angkatan", event.target.value)}
            >
              <option value="">Pilih angkatan</option>
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </SelectField>
          </div>
        </FormSection>

        <FormSection
          title="Role utama"
          required
          description="Pilih satu. Dipakai untuk mencocokkan kebutuhan lobby."
          invalid={Boolean(errors.mainRole)}
        >
          <div role="group" aria-label="Role utama" className="flex flex-wrap gap-2">
            {roles.map((role) => (
              <Chip key={role} selected={values.mainRole === role} onClick={() => set("mainRole", role)}>
                {role}
              </Chip>
            ))}
          </div>
          {errors.mainRole && <ErrorText>{errors.mainRole}</ErrorText>}
        </FormSection>

        <FormSection
          title="Keahlian & minat"
          description={`Pilih yang sesuai, maksimal ${MAX_SKILLS} keahlian.`}
          invalid={Boolean(errors.skills || errors.interests)}
        >
          <TagPicker
            noun="keahlian"
            suggestions={SKILLS}
            selected={values.skills}
            max={MAX_SKILLS}
            onChange={(next) => set("skills", next)}
          />
          {errors.skills && <ErrorText>{errors.skills}</ErrorText>}
          <h3 className="text-sm font-semibold text-muted-foreground">Minat lomba</h3>
          <TagPicker
            noun="minat"
            suggestions={INTERESTS}
            selected={values.interests}
            max={MAX_INTERESTS}
            onChange={(next) => set("interests", next)}
          />
          {errors.interests && <ErrorText>{errors.interests}</ErrorText>}
        </FormSection>

        <FormSection
          title="Proyek"
          description="Tambahkan proyek yang menunjukkan kemampuanmu."
          invalid={Boolean(errors.projects)}
        >
          <EntryEditor
            noun="proyek"
            entries={values.projects}
            error={errors.projects}
            onChange={(next) => set("projects", next)}
            onEditingChange={(editing) => setOpenEditors((c) => ({ ...c, projects: editing }))}
          />
        </FormSection>

        <FormSection
          title="Sertifikat & portofolio"
          description="Cantumkan sebagai tautan. Sertifikat hasil lomba diverifikasi lewat Lapor Hasil."
          invalid={Boolean(errors.certificates || errors.portfolio)}
        >
          <EntryEditor
            noun="sertifikat"
            entries={values.certificates}
            error={errors.certificates}
            onChange={(next) => set("certificates", next)}
            onEditingChange={(editing) => setOpenEditors((c) => ({ ...c, certificates: editing }))}
          />
          <TextField
            label="Tautan portofolio"
            inputMode="url"
            maxLength={500}
            value={values.portfolio}
            error={errors.portfolio}
            helper="Behance, Dribbble, GitHub, atau situs pribadi."
            onChange={(event) => set("portfolio", event.target.value)}
          />
        </FormSection>

        <section className="flex flex-col items-start gap-3 rounded-2xl border border-destructive/30 p-6">
          <h2 className="text-xl font-medium text-primary">Hapus akun</h2>
          <p className="text-sm font-normal text-muted-foreground">
            Profil dan bookmark akan dihapus permanen. Kamu otomatis keluar dari semua lobby aktif, dan
            status host berpindah ke anggota lain bila perlu.
          </p>
          <Button
            type="button"
            variant="ghost"
            size="lg"
            className="rounded-full px-4 font-semibold text-primary"
            onClick={() => setDeleting(true)}
          >
            Hapus akun
          </Button>
        </section>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <Link
            href="/profil"
            className={cn(
              buttonVariants({ variant: "ghost", size: "xl" }),
              "rounded-full px-6 text-base font-semibold text-primary",
            )}
          >
            Batal
          </Link>
          <Button type="submit" variant="pill" size="xl" className="px-6 text-base font-semibold" disabled={saving}>
            {saving ? "Menyimpan…" : "Simpan perubahan"}
          </Button>
        </div>
      </form>

      {/* Di luar form profil: dialog punya form sendiri. */}
      {deleting && <DeleteAccountDialog name={me.name} onClose={() => setDeleting(false)} />}
      </>
  );
}
