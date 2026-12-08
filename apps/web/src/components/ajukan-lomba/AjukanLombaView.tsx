/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronDown, Info, Trash2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { LEVEL_LABEL, MODE_LABEL, REGION_LABEL } from "@/lib/competition-format";
import type { CompetitionLevel, CompetitionMode, CompetitionRegion } from "@/data/competitions";
import {
  FOCUS_RING,
  GHOST_BUTTON,
  INPUT_CLASS,
  OUTLINE_BUTTON,
  PRIMARY_BUTTON,
} from "@/components/admin/parts";
import { toPayload, type SubmissionDraft } from "@/components/submit/draft";
import { TurnstileField } from "@/components/submit/TurnstileField";
import { createSubmission, SubmissionApiError } from "@/lib/submissions";

const CARD = "flex w-full flex-col gap-4 rounded-2xl border border-[#eadfe2] bg-white p-5";
const H3 = "font-display text-2xl leading-8 font-bold tracking-[-0.12px] text-[#1c1316]";
const SMALL_GHOST = cn(GHOST_BUTTON, "px-4 text-sm");
const SMALL_OUTLINE_PILL = cn(OUTLINE_BUTTON, "h-10 border-[1.5px] px-4 text-sm");
const POSTER_MAX = 2 * 1024 * 1024;
const MEMBER_OPTIONS = Array.from({ length: 10 }, (_, i) => String(i + 1));

type Identity = {
  firstName: string;
  lastName: string;
  institution: string;
  organization: string;
  email: string;
  phone: string;
};

type EventData = {
  title: string;
  level: CompetitionLevel | "";
  organizer: string;
  description: string;
  openAt: string;
  deadline: string;
  announcementAt: string;
  instagram: string;
};

type Branch = {
  key: number;
  name: string;
  categoryId: string;
  description: string;
  requirements: string;
  fee: string;
  prize: string;
  minMembers: string;
  maxMembers: string;
  quota: string;
  mode: CompetitionMode | "";
  region: CompetitionRegion | "";
  deadline: string;
  link: string;
};

type Errors = Record<string, string>;

/** Kolom identitas di server dan nama di form ini tidak sama; dipakai untuk memetakan error server. */
const SERVER_FIELD: Record<string, string> = {
  company: "institution",
  workEmail: "email",
  organization: "organization",
  phone: "phone",
  firstName: "firstName",
  lastName: "lastName",
  title: "title",
  organizer: "organizer",
  tingkat: "level",
  description: "description",
  registrationOpenAt: "openAt",
  announcementAt: "announcementAt",
  instagramUrl: "instagram",
};
const TRACK_SERVER_FIELD: Record<string, string> = {
  category: "categoryId",
  prizePool: "prize",
  registerUrl: "link",
};
const IDENTITY_FORM_KEYS = ["firstName", "lastName", "institution", "organization", "email", "phone"];

/** Bentuk draf untuk API publik. Kategori dikirim sebagai namanya; admin memilih ulang saat menyetujui. */
function toSubmissionDraft(identity: Identity, event: EventData, branches: Branch[], categoryNames: Map<string, string>): SubmissionDraft {
  return {
    firstName: identity.firstName,
    lastName: identity.lastName,
    company: identity.institution,
    organization: identity.organization,
    workEmail: identity.email,
    phone: identity.phone,
    title: event.title,
    organizer: event.organizer,
    tingkat: event.level,
    description: event.description,
    registrationOpenAt: event.openAt,
    announcementAt: event.announcementAt,
    timeline: [],
    instagramUrl: event.instagram,
    tracks: branches.map((b) => ({
      name: b.name,
      category: categoryNames.get(b.categoryId) ?? "",
      description: b.description,
      requirements: b.requirements,
      minMembers: b.minMembers,
      maxMembers: b.maxMembers,
      fee: b.fee,
      prizePool: b.prize,
      mode: b.mode,
      // Wilayah hanya untuk offline dan hybrid, sesuai aturan server.
      region: b.mode === "ONLINE" ? "" : b.region,
      // Tanggal tutup cabang kosong berarti sama dengan tanggal tutup acara.
      deadline: b.deadline || event.deadline,
      registerUrl: b.link,
      guidebookUrl: "",
    })),
  };
}

/** Error server `tracks.N.field` jadi `branchN.field` supaya tampil di kartu cabang yang benar. */
function mapServerErrors(fields: Record<string, string>): Errors {
  const out: Errors = {};
  for (const [key, message] of Object.entries(fields)) {
    const track = /^tracks\.(\d+)\.(\w+)$/.exec(key);
    if (track) {
      const field = TRACK_SERVER_FIELD[track[2]] ?? track[2];
      out[`branch${track[1]}.${field}`] = message;
    } else {
      out[SERVER_FIELD[key] ?? key] = message;
    }
  }
  return out;
}

const EMPTY_IDENTITY: Identity = {
  firstName: "",
  lastName: "",
  institution: "",
  organization: "",
  email: "",
  phone: "",
};

const EMPTY_EVENT: EventData = {
  title: "",
  level: "",
  organizer: "",
  description: "",
  openAt: "",
  deadline: "",
  announcementAt: "",
  instagram: "",
};

const emptyBranch = (key: number): Branch => ({
  key,
  name: "",
  categoryId: "",
  description: "",
  requirements: "",
  fee: "",
  prize: "",
  minMembers: "",
  maxMembers: "",
  quota: "",
  mode: "",
  region: "",
  deadline: "",
  link: "",
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/\S+$/i;

function checkIdentity(v: Identity): Errors {
  const e: Errors = {};
  if (!v.firstName.trim()) e.firstName = "Isi nama depan.";
  if (!v.lastName.trim()) e.lastName = "Isi nama belakang.";
  if (!v.institution.trim()) e.institution = "Isi nama institusi.";
  if (!EMAIL_RE.test(v.email.trim())) e.email = "Masukkan email yang valid.";
  if (!/^\+?\d{9,15}$/.test(v.phone.replace(/[\s-]/g, ""))) e.phone = "Masukkan nomor telepon 9–15 digit.";
  return e;
}

function checkEvent(v: EventData, branches: Branch[], poster: File | null): Errors {
  const e: Errors = {};
  if (!v.title.trim()) e.title = "Isi judul acara.";
  if (!v.level) e.level = "Pilih tingkat lomba.";
  if (!v.organizer.trim()) e.organizer = "Isi nama penyelenggara.";
  if (!v.description.trim()) e.description = "Isi deskripsi lomba.";
  if (!v.openAt) e.openAt = "Pilih tanggal.";
  if (!v.deadline) e.deadline = "Pilih tanggal.";
  else if (v.openAt && v.deadline < v.openAt) e.deadline = "Batas pendaftaran harus setelah tanggal dibuka.";
  if (!v.announcementAt) e.announcementAt = "Pilih tanggal.";
  else if (v.deadline && v.announcementAt < v.deadline) e.announcementAt = "Pengumuman harus setelah batas pendaftaran.";
  if (!/^https?:\/\/(www\.)?instagram\.com\/\S+/i.test(v.instagram.trim())) e.instagram = "Masukkan tautan Instagram yang lengkap.";
  if (!poster) e.poster = "Unggah poster lomba.";

  branches.forEach((b, i) => {
    const k = (f: string) => `branch${i}.${f}`;
    if (!b.name.trim()) e[k("name")] = "Isi nama cabang.";
    if (!b.categoryId) e[k("categoryId")] = "Pilih kategori.";
    if (!b.description.trim()) e[k("description")] = "Isi deskripsi cabang.";
    if (!b.requirements.trim()) e[k("requirements")] = "Isi syarat peserta.";
    if (!/^\d+$/.test(b.fee.replace(/\D/g, "") || "x")) e[k("fee")] = "Isi biaya, tulis 0 jika gratis.";
    if (!b.prize.trim()) e[k("prize")] = "Isi total hadiah.";
    if (!b.minMembers) e[k("minMembers")] = "Pilih jumlah.";
    if (!b.maxMembers) e[k("maxMembers")] = "Pilih jumlah.";
    else if (b.minMembers && Number(b.maxMembers) < Number(b.minMembers)) e[k("maxMembers")] = "Tidak boleh kurang dari minimal.";
    if (b.quota && !/^\d+$/.test(b.quota.trim())) e[k("quota")] = "Isi angka saja.";
    if (!b.mode) e[k("mode")] = "Pilih format.";
    else if (b.mode !== "ONLINE" && !b.region) e[k("region")] = "Pilih wilayah untuk lomba offline atau hybrid.";
    if (!URL_RE.test(b.link.trim())) e[k("link")] = "Masukkan tautan yang diawali https://";
  });
  return e;
}

// Isian contoh untuk mencoba alur form dengan cepat.
const SAMPLE_IDENTITY: Identity = {
  firstName: "Nabila",
  lastName: "Putri",
  institution: "UPN \"Veteran\" Jakarta",
  organization: "Himpunan Mahasiswa Informatika",
  email: "nabila.putri@upnvj.ac.id",
  phone: "081234567890",
};

export function AjukanLombaView() {
  const [step, setStep] = useState<1 | 2>(1);
  const [identity, setIdentity] = useState<Identity>(EMPTY_IDENTITY);
  const [event, setEvent] = useState<EventData>(EMPTY_EVENT);
  const [branches, setBranches] = useState<Branch[]>([emptyBranch(0)]);
  const [poster, setPoster] = useState<File | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaKey, setCaptchaKey] = useState(0);
  const [sending, setSending] = useState(false);
  const [sentId, setSentId] = useState<string | null>(null);
  const [showTerms, setShowTerms] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [categories, setCategories] = useState<{ id: number; name: string }[] | null>(null);
  const [categoryError, setCategoryError] = useState(false);

  useEffect(() => {
    fetch("/api/categories", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((body: { data?: { id: number; name: string }[] }) => setCategories(body.data ?? []))
      .catch(() => setCategoryError(true));
  }, []);

  const setId = (field: keyof Identity) => (value: string) => setIdentity((v) => ({ ...v, [field]: value }));
  const setEv = (field: keyof EventData) => (value: string) => setEvent((v) => ({ ...v, [field]: value }));
  const setBranch = (index: number, field: keyof Branch) => (value: string) =>
    setBranches((list) => list.map((b, i) => (i === index ? { ...b, [field]: value } : b)));

  const goNext = () => {
    const found = checkIdentity(identity);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goBack = () => {
    setErrors({});
    setNotice(null);
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const fillEventSample = () => {
    setEvent({
      title: "Lomba Desain UI/UX Nasional 2027",
      level: "NASIONAL",
      organizer: "Himpunan Mahasiswa Informatika",
      description: "Kompetisi desain antarmuka untuk mahasiswa aktif se-Indonesia dengan tema layanan publik digital.",
      openAt: "2027-01-10",
      deadline: "2027-02-10",
      announcementAt: "2027-03-01",
      instagram: "https://instagram.com/contoh.lomba",
    });
    setBranches((list) =>
      list.map((b, i) =>
        i === 0
          ? {
              ...b,
              name: "Desain UI/UX",
              categoryId: categories?.[0] ? String(categories[0].id) : "",
              description: "Peserta merancang prototipe aplikasi untuk satu masalah layanan publik.",
              requirements: "Mahasiswa aktif D3/S1, satu tim dari kampus yang sama.",
              fee: "0",
              prize: "Rp5.000.000",
              minMembers: "2",
              maxMembers: "3",
              mode: "ONLINE",
              link: "https://contoh.id/guidebook",
            }
          : b,
      ),
    );
  };

  const submit = async () => {
    const found = checkEvent(event, branches, poster);
    if (!agreed) found.agreed = "Setujui syarat dan ketentuan dulu.";
    if (!captchaToken) found.captcha = "Selesaikan captcha dulu.";
    setErrors(found);
    setNotice(null);
    if (Object.keys(found).length > 0 || !poster || !captchaToken) return;

    const categoryNames = new Map((categories ?? []).map((c) => [String(c.id), c.name]));
    const form = new FormData();
    form.append("data", JSON.stringify(toPayload(toSubmissionDraft(identity, event, branches, categoryNames))));
    form.append("captchaToken", captchaToken);
    form.append("poster", poster);

    setSending(true);
    try {
      const created = await createSubmission(form);
      setSentId(created.id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      // Captcha sekali pakai: setelah kiriman gagal, widget dimuat ulang dan token lama dibuang.
      setCaptchaToken(null);
      setCaptchaKey((k) => k + 1);
      if (err instanceof SubmissionApiError && Object.keys(err.fields).length > 0) {
        const mapped = mapServerErrors(err.fields);
        setErrors(mapped);
        if (Object.keys(mapped).some((k) => IDENTITY_FORM_KEYS.includes(k))) setStep(1);
        setNotice("Ada isian yang perlu diperbaiki. Cek tanda merah di form.");
      } else {
        setNotice(err instanceof Error ? err.message : "Pengajuan belum terkirim. Coba lagi.");
      }
    } finally {
      setSending(false);
    }
  };

  if (sentId) {
    return (
      <div className="min-h-dvh bg-[#fbf7f7]">
        <header className="sticky top-0 z-20 flex h-18 items-center justify-between bg-white px-6 lg:px-32">
          <Link href="/" aria-label="Beranda Veteran Achieve" className={cn("rounded-lg", FOCUS_RING)}>
            <img src="/img/sidebar/wordmark-vachieve.svg" alt="Veteran Achieve" width={121} height={28} className="block h-7 w-[121px]" />
          </Link>
          <Link href="/" className={SMALL_GHOST}>
            Kembali ke landing
          </Link>
        </header>
        <main className="flex flex-col gap-4 px-6 pt-6 pb-12 lg:px-32">
          <section className={cn(CARD, "max-w-[640px]")} aria-live="polite">
            <h1 className={H3}>Pengajuan terkirim</h1>
            <p className="text-sm leading-6 text-[#5c4b50]">
              Kami sudah mengirim tautan konfirmasi ke {identity.email}. Klik tautan itu dalam 24 jam. Setelah email
              dikonfirmasi, pengajuanmu masuk antrean admin dan keputusannya dikirim ke email yang sama.
            </p>
            <Link href="/" className={cn(PRIMARY_BUTTON, "self-start")}>
              Kembali ke beranda
            </Link>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#fbf7f7]">
      <header className="sticky top-0 z-20 flex h-18 items-center justify-between bg-white px-6 lg:px-32">
        <Link href="/" aria-label="Beranda Veteran Achieve" className={cn("rounded-lg", FOCUS_RING)}>
          <img src="/img/sidebar/wordmark-vachieve.svg" alt="Veteran Achieve" width={121} height={28} className="block h-7 w-[121px]" />
        </Link>
        <Link href="/" className={SMALL_GHOST}>
          Kembali ke landing
        </Link>
      </header>

      <main className="flex flex-col gap-4 px-6 pt-6 pb-12 lg:px-32">
        <h1 className="font-display text-[32px] leading-10 font-bold tracking-[-0.4px] text-[#1c1316] md:text-[40px] md:leading-12">
          Ajukan lomba
        </h1>
        <p className="text-base leading-6 text-[#5c4b50]">
          Kirim lomba mahasiswa untuk ditinjau dan ditampilkan di Veteran Achieve. Form dapat diisi tanpa akun.
        </p>

        <div className="flex flex-col items-start gap-6 lg:flex-row">
          <div className="flex w-full min-w-0 flex-1 flex-col gap-3">
            <p className="text-base leading-6 font-semibold text-[#7a1530]">Langkah {step} dari 2</p>

            {step === 1 ? (
              <section className={CARD} aria-labelledby="identitas-title">
                <h2 id="identitas-title" className={H3}>
                  Identitas pengaju
                </h2>
                <Pair>
                  <TextField label="Nama depan" required placeholder="Contoh: Nabila" value={identity.firstName} onChange={setId("firstName")} error={errors.firstName} autoComplete="given-name" />
                  <TextField label="Nama belakang" required placeholder="Contoh: Putri" value={identity.lastName} onChange={setId("lastName")} error={errors.lastName} autoComplete="family-name" />
                </Pair>
                <Pair>
                  <TextField label="Perusahaan atau universitas" required placeholder="Nama institusi resmi" value={identity.institution} onChange={setId("institution")} error={errors.institution} autoComplete="organization" />
                  <TextField label="Organisasi (opsional)" placeholder="Contoh: BEM atau himpunan" value={identity.organization} onChange={setId("organization")} />
                </Pair>
                <Pair>
                  <TextField label="Email kerja" required type="email" placeholder="nama@institusi.ac.id" value={identity.email} onChange={setId("email")} error={errors.email} autoComplete="email" />
                  <TextField label="Nomor telepon" required type="tel" placeholder="Contoh: 08xxxxxxxxxx" value={identity.phone} onChange={setId("phone")} error={errors.phone} autoComplete="tel" />
                </Pair>
                <div className="flex flex-wrap items-center gap-3">
                  <button type="button" onClick={goNext} className={PRIMARY_BUTTON}>
                    Lanjut ke data lomba
                  </button>
                  <button type="button" onClick={() => setIdentity(SAMPLE_IDENTITY)} className={SMALL_GHOST}>
                    Isi data contoh
                  </button>
                </div>
              </section>
            ) : (
              <>
                <section className={CARD} aria-labelledby="acara-title">
                  <h2 id="acara-title" className={H3}>
                    Data acara
                  </h2>
                  <Pair>
                    <TextField label="Judul acara" required placeholder="Nama resmi lomba" value={event.title} onChange={setEv("title")} error={errors.title} />
                    <SelectField
                      label="Tingkat"
                      required
                      placeholder="Pilih tingkat lomba"
                      value={event.level}
                      onChange={setEv("level")}
                      error={errors.level}
                      options={Object.entries(LEVEL_LABEL)}
                    />
                  </Pair>
                  <TextField label="Penyelenggara" required placeholder="Nama penyelenggara" value={event.organizer} onChange={setEv("organizer")} error={errors.organizer} />
                  <TextAreaField label="Deskripsi lomba" required placeholder="Ringkasan tujuan dan kegiatan" value={event.description} onChange={setEv("description")} error={errors.description} />
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <TextField label="Pendaftaran dibuka" required type="date" value={event.openAt} onChange={setEv("openAt")} error={errors.openAt} />
                    <TextField label="Batas pendaftaran" required type="date" value={event.deadline} onChange={setEv("deadline")} error={errors.deadline} />
                    <TextField label="Pengumuman" required type="date" value={event.announcementAt} onChange={setEv("announcementAt")} error={errors.announcementAt} />
                  </div>
                  <TextField label="Link Instagram" required type="url" placeholder="https://instagram.com/…" value={event.instagram} onChange={setEv("instagram")} error={errors.instagram} />
                  <PosterField file={poster} onChange={setPoster} error={errors.poster} onError={(message) => setErrors((e) => ({ ...e, poster: message }))} />
                  <button type="button" onClick={fillEventSample} className={cn(SMALL_GHOST, "self-start")}>
                    Isi data contoh
                  </button>
                </section>

                {branches.map((branch, index) => {
                  const err = (f: string) => errors[`branch${index}.${f}`];
                  return (
                    <section key={branch.key} className={CARD} aria-labelledby={`cabang-${branch.key}`}>
                      <div className="flex items-center justify-between gap-3">
                        <h2 id={`cabang-${branch.key}`} className={H3}>
                          Cabang {index + 1}
                        </h2>
                        {branches.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setBranches((list) => list.filter((b) => b.key !== branch.key))}
                            className={SMALL_GHOST}
                          >
                            <Trash2 className="size-4" aria-hidden />
                            Hapus cabang
                          </button>
                        )}
                      </div>
                      <Pair>
                        <TextField label="Nama cabang" required placeholder="Contoh: Desain UI/UX" value={branch.name} onChange={setBranch(index, "name")} error={err("name")} />
                        <SelectField
                          label="Kategori"
                          required
                          placeholder={categoryError ? "Kategori gagal dimuat" : categories ? "Pilih kategori" : "Memuat kategori..."}
                          value={branch.categoryId}
                          onChange={setBranch(index, "categoryId")}
                          error={err("categoryId")}
                          options={(categories ?? []).map((c) => [String(c.id), c.name])}
                          disabled={!categories || categories.length === 0}
                        />
                      </Pair>
                      <Pair>
                        <TextAreaField label="Deskripsi cabang" required placeholder="Ringkasan cabang" value={branch.description} onChange={setBranch(index, "description")} error={err("description")} />
                        <TextAreaField label="Syarat peserta" required placeholder="Contoh: mahasiswa aktif" value={branch.requirements} onChange={setBranch(index, "requirements")} error={err("requirements")} />
                      </Pair>
                      <Pair>
                        <TextField label="Biaya pendaftaran" required inputMode="numeric" placeholder="Rp0 jika gratis" value={branch.fee} onChange={setBranch(index, "fee")} error={err("fee")} />
                        <TextField label="Total hadiah" required placeholder="Contoh: Rp5.000.000" value={branch.prize} onChange={setBranch(index, "prize")} error={err("prize")} />
                      </Pair>
                      <Pair>
                        <SelectField label="Minimal anggota" required placeholder="1–10 orang" value={branch.minMembers} onChange={setBranch(index, "minMembers")} error={err("minMembers")} options={MEMBER_OPTIONS.map((n) => [n, `${n} orang`])} />
                        <SelectField label="Maksimal anggota" required placeholder="1–10 orang" value={branch.maxMembers} onChange={setBranch(index, "maxMembers")} error={err("maxMembers")} options={MEMBER_OPTIONS.map((n) => [n, `${n} orang`])} />
                      </Pair>
                      <Pair>
                        <TextField label="Kuota tim (opsional)" inputMode="numeric" placeholder="Contoh: 50 tim" value={branch.quota} onChange={setBranch(index, "quota")} error={err("quota")} />
                        <SelectField label="Format" required placeholder="Online, Offline, atau Hybrid" value={branch.mode} onChange={setBranch(index, "mode")} error={err("mode")} options={Object.entries(MODE_LABEL)} />
                      </Pair>
                      <Pair>
                        <SelectField
                          label="Wilayah (Offline atau Hybrid)"
                          required={branch.mode !== "ONLINE"}
                          placeholder={branch.mode === "ONLINE" ? "Tidak berlaku untuk Online" : "Pilih wilayah"}
                          value={branch.region}
                          onChange={setBranch(index, "region")}
                          error={err("region")}
                          disabled={branch.mode === "ONLINE"}
                          options={Object.entries(REGION_LABEL)}
                        />
                        <TextField label="Deadline cabang (opsional)" type="date" value={branch.deadline} onChange={setBranch(index, "deadline")} hint="Kosongkan jika sama dengan acara" />
                      </Pair>
                      <TextField label="Link guidebook atau pendaftaran" required type="url" placeholder="https://…" value={branch.link} onChange={setBranch(index, "link")} error={err("link")} />
                    </section>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setBranches((list) => [...list, emptyBranch(Math.max(...list.map((b) => b.key)) + 1)])}
                  className={cn(SMALL_OUTLINE_PILL, "self-start")}
                >
                  Tambah cabang
                </button>

                <section className={CARD} aria-label="Persetujuan">
                  <button
                    type="button"
                    onClick={() => setShowTerms((v) => !v)}
                    aria-expanded={showTerms}
                    className={cn(SMALL_GHOST, "self-start")}
                  >
                    Baca syarat dan ketentuan
                  </button>
                  {showTerms && (
                    <div className="rounded-xl bg-[#fbf7f7] p-4 text-sm leading-5 text-[#5c4b50]">
                      Data yang kamu kirim dipakai admin Veteran Achieve untuk memeriksa identitas pengaju dan keaslian lomba.
                      Admin bisa menolak pengajuan yang tidak lengkap atau tidak bisa dipastikan sumbernya. Lomba yang disetujui
                      tayang di Daftar Lomba, dan keputusannya dikirim ke email kerja yang kamu isi.
                    </div>
                  )}
                  <CheckPill checked={agreed} onChange={setAgreed} error={errors.agreed}>
                    Setuju dengan syarat dan ketentuan
                  </CheckPill>
                  <div className="flex flex-col gap-2">
                    <TurnstileField onToken={setCaptchaToken} resetKey={captchaKey} />
                    {errors.captcha && <p className="text-sm leading-5 text-[#b42318]">{errors.captcha}</p>}
                  </div>

                  {notice && (
                    <p role="status" className="flex items-start gap-2 rounded-xl border border-[#f5b8c6] bg-[#fdf0f3] p-3 text-sm leading-5 text-[#7a1530]">
                      <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                      {notice}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <button type="button" onClick={submit} disabled={sending} className={PRIMARY_BUTTON}>
                      {sending ? "Mengirim..." : "Kirim pengajuan"}
                    </button>
                    <button type="button" onClick={goBack} className={SMALL_GHOST}>
                      Kembali
                    </button>
                  </div>
                </section>
              </>
            )}
          </div>

          <aside className="flex w-full flex-col gap-4 rounded-2xl border border-[#eadfe2] bg-[#fbf7f7] p-5 lg:w-[316px] lg:shrink-0">
            <h2 className={H3}>Setelah dikirim</h2>
            <ol className="flex flex-col gap-4 text-sm leading-5 text-[#5c4b50]">
              <li>1. Konfirmasi alamat email kerja.</li>
              <li>2. Admin memeriksa identitas dan tautan resmi.</li>
              <li>3. Keputusan dikirim ke email kerja. Lomba yang disetujui tayang di Beranda.</li>
            </ol>
          </aside>
        </div>
      </main>
    </div>
  );
}

function Pair({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>;
}

function Label({ htmlFor, required, children }: { htmlFor: string; required?: boolean; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="flex gap-1.5 text-sm leading-5 font-semibold text-[#1c1316]">
      {children}
      {required && <span className="text-[#cf2a56]">*</span>}
    </label>
  );
}

function Message({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  if (error)
    return (
      <p id={id} className="text-sm leading-5 text-[#b42318]">
        {error}
      </p>
    );
  if (hint)
    return (
      <p id={id} className="text-xs leading-4 text-[#7d6a70]">
        {hint}
      </p>
    );
  return null;
}

type BaseProps = {
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  placeholder?: string;
  disabled?: boolean;
};

const FIELD_INPUT = cn(INPUT_CLASS, "h-12 py-0 placeholder:text-[#7d6a70]");

function TextField({
  label,
  required,
  value,
  onChange,
  error,
  hint,
  placeholder,
  disabled,
  type = "text",
  inputMode,
  autoComplete,
}: BaseProps & {
  type?: "text" | "email" | "tel" | "url" | "date";
  inputMode?: "numeric";
  autoComplete?: string;
}) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      <input
        id={id}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={FIELD_INPUT}
      />
      <Message id={`${id}-msg`} error={error} hint={hint} />
    </div>
  );
}

function TextAreaField({ label, required, value, onChange, error, placeholder }: BaseProps) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      <textarea
        id={id}
        value={value}
        placeholder={placeholder}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-msg` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={cn(INPUT_CLASS, "h-30 resize-y placeholder:text-[#7d6a70]")}
      />
      <Message id={`${id}-msg`} error={error} />
    </div>
  );
}

function SelectField({
  label,
  required,
  value,
  onChange,
  error,
  placeholder,
  disabled,
  options,
}: BaseProps & { options: [string, string][] }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      <div className="relative">
        <select
          id={id}
          value={value}
          disabled={disabled}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-msg` : undefined}
          onChange={(e) => onChange(e.target.value)}
          className={cn(FIELD_INPUT, "appearance-none pr-10", !value && "text-[#7d6a70]")}
        >
          <option value="">{placeholder}</option>
          {options.map(([v, text]) => (
            <option key={v} value={v}>
              {text}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-[#5c4b50]" aria-hidden />
      </div>
      <Message id={`${id}-msg`} error={error} />
    </div>
  );
}

function PosterField({
  file,
  onChange,
  error,
  onError,
}: {
  file: File | null;
  onChange: (file: File | null) => void;
  error?: string;
  onError: (message: string) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className={cn(
          "flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-[#f5b8c6] bg-[#fdf0f3] p-4 transition hover:border-[#9b1b3d] has-focus-visible:ring-3 has-focus-visible:ring-[#9b1b3d]/40",
          error && "border-[#b42318]",
        )}
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#9b1b3d]">
          <Upload className="size-5" aria-hidden />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-sm leading-5 font-semibold text-[#1c1316]">
            {file ? file.name : "Unggah poster lomba"}
          </span>
          <span className="text-xs leading-4 font-medium text-[#7d6a70]">
            {file ? "Klik untuk mengganti poster" : "JPG atau PNG, maksimal 2 MB"}
          </span>
        </span>
        <input
          id={id}
          type="file"
          accept="image/jpeg,image/png"
          className="sr-only"
          aria-describedby={error ? `${id}-msg` : undefined}
          onChange={(e) => {
            const picked = e.target.files?.[0] ?? null;
            e.target.value = "";
            if (!picked) return;
            if (!["image/jpeg", "image/png"].includes(picked.type)) return onError("Poster harus JPG atau PNG.");
            if (picked.size > POSTER_MAX) return onError("Ukuran poster maksimal 2 MB.");
            onError("");
            onChange(picked);
          }}
        />
      </label>
      <Message id={`${id}-msg`} error={error || undefined} />
    </div>
  );
}

function CheckPill({
  checked,
  onChange,
  error,
  children,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(SMALL_OUTLINE_PILL, "self-start", checked && "bg-[#9b1b3d] text-white hover:bg-[#7a1530]")}
      >
        {children}
      </button>
      {error && <p className="text-sm leading-5 text-[#b42318]">{error}</p>}
    </div>
  );
}
