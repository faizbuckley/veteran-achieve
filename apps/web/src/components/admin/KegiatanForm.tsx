"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { showToast } from "@/components/profile/Toast";
import { useAdminData } from "@/hooks/useAdminData";
import {
  AdminApiError,
  createKegiatan,
  getCategories,
  getKegiatan,
  publishKegiatan,
  updateKegiatan,
  type AdminKegiatan,
  type KegiatanJenis,
} from "@/lib/admin";
import { cn } from "@/lib/utils";
import {
  Card,
  ErrorState,
  FieldLabel,
  GHOST_BUTTON,
  INPUT_CLASS,
  LoadingState,
  OUTLINE_BUTTON,
  PRIMARY_BUTTON,
  PageHeader,
} from "./parts";
import { TracksEditor } from "./TracksEditor";

// Figma: "Admin / Desktop · Form Lomba" (621:36440). Detail di atas berlaku untuk lomba induk;
// cabang tim (FR-79) dikelola di kartu "Cabang lomba" setelah lomba dibuat.

type Values = Record<string, string>;

const EMPTY: Values = {
  title: "",
  organizer: "",
  description: "",
  tingkat: "",
  registrationOpenAt: "",
  deadline: "",
  announcementAt: "",
  registerUrl: "",
  posterUrl: "",
  categoryId: "",
  requirements: "",
  fee: "",
  prizePool: "",
  tipePeserta: "INDIVIDU",
  teamSizeMin: "",
  teamSizeMax: "",
  mode: "ONLINE",
  region: "",
  guidebookUrl: "",
  startsAt: "",
  location: "",
  speaker: "",
};

/** ISO -> "YYYY-MM-DD" waktu Jakarta. */
const toDateInput = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }) : "";

/** ISO -> "YYYY-MM-DDTHH:mm" waktu Jakarta. */
function toDateTimeInput(iso: string | null) {
  if (!iso) return "";
  const local = new Date(new Date(iso).getTime() + 7 * 3_600_000);
  return local.toISOString().slice(0, 16);
}

function fromItem(item: AdminKegiatan): Values {
  return {
    ...EMPTY,
    title: item.title,
    organizer: item.organizer,
    description: item.description,
    tingkat: item.tingkat ?? "",
    registrationOpenAt: toDateInput(item.registrationOpenAt),
    deadline: toDateInput(item.deadline),
    announcementAt: toDateInput(item.announcementAt),
    registerUrl: item.registerUrl,
    posterUrl: item.posterUrl ?? "",
    categoryId: item.categoryId ? String(item.categoryId) : "",
    requirements: item.requirements ?? "",
    fee: String(item.fee ?? 0),
    prizePool: item.prizePool != null ? String(item.prizePool) : "",
    tipePeserta: item.tipePeserta ?? "INDIVIDU",
    teamSizeMin: item.teamSizeMin != null ? String(item.teamSizeMin) : "",
    teamSizeMax: item.teamSizeMax != null ? String(item.teamSizeMax) : "",
    mode: item.mode,
    region: item.region ?? "",
    guidebookUrl: item.guidebookUrl ?? "",
    startsAt: toDateTimeInput(item.startsAt),
    location: item.location ?? "",
    speaker: item.speaker ?? "",
  };
}

const digits = (value: string) => value.replace(/\D/g, "");
const orNull = (value: string) => (value.trim() === "" ? null : value.trim());
const wib = (date: string, time: string) => (date ? `${date}T${time}:00+07:00` : "");

function toPayload(jenis: KegiatanJenis, v: Values): Record<string, unknown> {
  const common = {
    title: v.title.trim(),
    organizer: v.organizer.trim(),
    description: v.description.trim(),
    mode: v.mode,
    fee: Number(digits(v.fee) || 0),
    registerUrl: v.registerUrl.trim(),
    posterUrl: orNull(v.posterUrl),
  };
  if (jenis === "SEMINAR") {
    return {
      ...common,
      startsAt: v.startsAt ? `${v.startsAt}:00+07:00` : "",
      location: v.location.trim(),
      speaker: orNull(v.speaker),
    };
  }
  const tim = v.tipePeserta === "TIM";
  return {
    ...common,
    categoryId: v.categoryId ? Number(v.categoryId) : null,
    tingkat: v.tingkat || undefined,
    // Pendaftaran dibuka pukul 00.00 WIB, ditutup 23.59 WIB pada tanggal yang dipilih.
    registrationOpenAt: wib(v.registrationOpenAt, "00:00"),
    deadline: wib(v.deadline, "23:59"),
    announcementAt: wib(v.announcementAt, "12:00"),
    tipePeserta: v.tipePeserta,
    teamSizeMin: tim ? Number(v.teamSizeMin) || null : null,
    teamSizeMax: tim ? Number(v.teamSizeMax) || null : null,
    region: v.mode === "ONLINE" ? null : v.region || null,
    requirements: v.requirements.trim(),
    guidebookUrl: orNull(v.guidebookUrl),
    prizePool: v.prizePool ? Number(digits(v.prizePool)) : null,
  };
}

function sample(jenis: KegiatanJenis, categoryId: string): Values {
  const day = (offset: number) => toDateInput(new Date(Date.now() + offset * 86_400_000).toISOString());
  if (jenis === "SEMINAR") {
    return {
      ...EMPTY,
      title: "Seminar Karier Product Design",
      organizer: "HIMA SI UPNVJ",
      description: "Bincang karier bersama praktisi product design: portofolio, wawancara, dan tren industri.",
      startsAt: `${day(14)}T13:00`,
      mode: "ONLINE",
      location: "Zoom",
      speaker: "Praktisi Product Design",
      registerUrl: "https://instagram.com/upnvj",
      fee: "0",
    };
  }
  return {
    ...EMPTY,
    title: "Hackathon Kota Cerdas 2027",
    organizer: "Biro Kemahasiswaan UPNVJ",
    description: "Kompetisi membangun solusi digital untuk masalah kota dalam 48 jam bersama tim lintas jurusan.",
    tingkat: "NASIONAL",
    registrationOpenAt: day(1),
    deadline: day(21),
    announcementAt: day(35),
    registerUrl: "https://instagram.com/upnvj",
    categoryId,
    requirements: "Mahasiswa aktif D3/S1.",
    fee: "0",
    prizePool: "5000000",
    tipePeserta: "TIM",
    teamSizeMin: "2",
    teamSizeMax: "4",
    mode: "ONLINE",
  };
}

export function KegiatanForm({ id, jenis: initialJenis }: { id?: string; jenis: KegiatanJenis }) {
  const loader = useCallback(async () => {
    const [categories, item] = await Promise.all([getCategories(), id ? getKegiatan(id) : Promise.resolve(null)]);
    return { categories, item };
  }, [id]);
  const { state, reload } = useAdminData(loader);

  if (!state.data) {
    return state.status === "error" ? <ErrorState message={state.message} onRetry={reload} /> : <LoadingState />;
  }
  return (
    <FormBody
      key={state.data.item?.id ?? "baru"}
      item={state.data.item}
      jenis={state.data.item?.jenis ?? initialJenis}
      categories={state.data.categories}
    />
  );
}

function FormBody({
  item,
  jenis,
  categories,
}: {
  item: AdminKegiatan | null;
  jenis: KegiatanJenis;
  categories: { id: number; name: string }[];
}) {
  const router = useRouter();
  const [values, setValues] = useState<Values>(() => (item ? fromItem(item) : EMPTY));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<"draft" | "publish" | null>(null);
  const lomba = jenis === "LOMBA";
  const label = lomba ? "lomba" : "seminar";

  useEffect(() => {
    if (Object.keys(errors).length > 0) document.getElementById("form-message")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [errors]);

  const set = (key: string) => (value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const save = async (publish: boolean) => {
    setBusy(publish ? "publish" : "draft");
    setErrors({});
    setMessage(null);
    try {
      const payload = toPayload(jenis, values);
      const saved = item ? await updateKegiatan(item.id, payload) : await createKegiatan({ jenis, ...payload });
      if (publish && !saved.published) await publishKegiatan(saved.id, true);
      if (!publish && item?.published) {
        showToast(`Perubahan ${saved.title} disimpan.`);
      } else {
        showToast(publish ? `${saved.title} diterbitkan dan tampil di Beranda.` : `${saved.title} disimpan sebagai draf.`);
      }
      router.push(`/admin/lomba?${jenis === "SEMINAR" ? "jenis=SEMINAR&" : ""}baru=${saved.id}`);
    } catch (err) {
      if (err instanceof AdminApiError && Object.keys(err.fields).length > 0) {
        setErrors(err.fields);
        setMessage("Periksa lagi isian yang ditandai.");
      } else {
        setMessage(err instanceof Error ? err.message : "Gagal menyimpan.");
      }
      setBusy(null);
    }
  };

  const field = (key: string) => ({ value: values[key] ?? "", onChange: set(key), error: errors[key] });

  return (
    <>
      <PageHeader
        title={item ? `Ubah ${label}` : `Tambah ${label}`}
        description={`${lomba ? "Lomba" : "Seminar"} langsung muncul di Beranda dan Daftar ${lomba ? "Lomba" : "Seminar"} setelah diterbitkan.`}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save(true);
        }}
        className="flex w-full flex-col gap-4"
        noValidate
      >
        <Card className="gap-4 p-5 md:p-6">
          <h2 className="font-display text-2xl font-bold text-[#1c1316]">Data acara</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="Judul acara" placeholder={`Nama resmi ${label}`} required {...field("title")} />
            {lomba ? (
              <SelectField
                label="Tingkat"
                required
                placeholder="Pilih tingkat lomba"
                options={[
                  ["KAMPUS", "Kampus"],
                  ["REGIONAL", "Regional"],
                  ["NASIONAL", "Nasional"],
                  ["INTERNASIONAL", "Internasional"],
                ]}
                {...field("tingkat")}
              />
            ) : (
              <TextField label="Pembicara" placeholder="Nama pembicara (opsional)" {...field("speaker")} />
            )}
          </div>
          <TextField label="Penyelenggara" placeholder="Nama penyelenggara" required {...field("organizer")} />
          <TextField label={`Deskripsi ${label}`} placeholder="Ringkasan tujuan dan kegiatan" required multiline {...field("description")} />
          {lomba ? (
            <div className="grid gap-4 md:grid-cols-3">
              <TextField label="Pendaftaran dibuka" type="date" required {...field("registrationOpenAt")} />
              <TextField label="Batas pendaftaran" type="date" required {...field("deadline")} />
              <TextField label="Pengumuman" type="date" required {...field("announcementAt")} />
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              <TextField label="Tanggal & jam (WIB)" type="datetime-local" required {...field("startsAt")} />
              <SelectField
                label="Format"
                required
                options={[
                  ["ONLINE", "Online"],
                  ["OFFLINE", "Offline"],
                  ["HYBRID", "Hybrid"],
                ]}
                {...field("mode")}
              />
              <TextField label="Lokasi" placeholder="Contoh: Zoom atau Kampus Pondok Labu" required {...field("location")} />
            </div>
          )}
          <TextField
            label="Link pendaftaran atau Instagram"
            placeholder="https://instagram.com/..."
            type="url"
            required
            {...field("registerUrl")}
          />
          <TextField
            label="Link poster (opsional)"
            placeholder="https://... (JPG atau PNG)"
            type="url"
            hint="Tempel tautan gambar poster. Unggah berkas langsung belum tersedia."
            {...field("posterUrl")}
          />
          {!lomba && (
            <TextField label="Biaya pendaftaran" placeholder="0 jika gratis" inputMode="numeric" {...field("fee")} />
          )}
          {!item && (
            <button
              type="button"
              onClick={() => setValues(sample(jenis, categories[0] ? String(categories[0].id) : ""))}
              className={cn(GHOST_BUTTON, "self-start px-4 text-sm")}
            >
              Isi data contoh
            </button>
          )}
        </Card>

        {lomba && (
          <Card className="gap-4 p-5 md:p-6">
            <h2 className="font-display text-2xl font-bold text-[#1c1316]">Detail lomba</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <SelectField
                label="Kategori"
                required
                placeholder="Pilih kategori"
                options={categories.map((c) => [String(c.id), c.name])}
                {...field("categoryId")}
              />
              <TextField label="Syarat peserta" placeholder="Contoh: mahasiswa aktif" required {...field("requirements")} />
              <TextField label="Biaya pendaftaran" placeholder="0 jika gratis" inputMode="numeric" {...field("fee")} />
              <TextField label="Total hadiah" placeholder="Contoh: 5000000" inputMode="numeric" {...field("prizePool")} />
              <SelectField
                label="Peserta"
                required
                options={[
                  ["INDIVIDU", "Individu"],
                  ["TIM", "Tim"],
                ]}
                {...field("tipePeserta")}
              />
              <SelectField
                label="Format"
                required
                options={[
                  ["ONLINE", "Online"],
                  ["OFFLINE", "Offline"],
                  ["HYBRID", "Hybrid"],
                ]}
                {...field("mode")}
              />
              {values.tipePeserta === "TIM" && (
                <>
                  <TextField label="Minimal anggota" placeholder="2–20 orang" inputMode="numeric" required {...field("teamSizeMin")} />
                  <TextField label="Maksimal anggota" placeholder="2–20 orang" inputMode="numeric" required {...field("teamSizeMax")} />
                </>
              )}
              {values.mode !== "ONLINE" && (
                <SelectField
                  label="Wilayah (Offline atau Hybrid)"
                  required
                  placeholder="Pilih wilayah"
                  options={[
                    ["JABODETABEK", "Jabodetabek"],
                    ["JAWA", "Jawa"],
                    ["LUAR_JAWA", "Luar Jawa"],
                  ]}
                  {...field("region")}
                />
              )}
              <TextField label="Link guidebook (opsional)" placeholder="https://..." type="url" {...field("guidebookUrl")} />
            </div>
          </Card>
        )}

        <div id="form-message" className="flex flex-wrap items-center justify-end gap-3">
          {message && (
            <p role="alert" className="mr-auto text-sm font-medium text-[#b42318]">
              {message}
              {errors._ ? ` ${errors._}` : ""}
            </p>
          )}
          <Link href={`/admin/lomba${jenis === "SEMINAR" ? "?jenis=SEMINAR" : ""}`} className={GHOST_BUTTON}>
            Batal
          </Link>
          <button type="button" onClick={() => save(false)} disabled={busy !== null} className={OUTLINE_BUTTON}>
            {busy === "draft" ? "Menyimpan..." : item?.published ? "Simpan perubahan" : "Simpan draf"}
          </button>
          {!item?.published && (
            <button type="submit" disabled={busy !== null} className={PRIMARY_BUTTON}>
              {busy === "publish" ? "Menerbitkan..." : `Terbitkan ${label}`}
            </button>
          )}
        </div>
      </form>

      {/* Di luar form utama: editor cabang punya form sendiri dan menyimpan langsung ke API. */}
      {lomba && item?.tipePeserta === "TIM" && <TracksEditor kegiatanId={item.id} />}
    </>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  hint?: ReactNode;
}

function TextField({
  label,
  value,
  onChange,
  error,
  required,
  hint,
  placeholder,
  type = "text",
  multiline = false,
  inputMode,
}: FieldProps & {
  placeholder?: string;
  type?: string;
  multiline?: boolean;
  inputMode?: "numeric" | "text";
}) {
  const id = `field-${label.replace(/\W+/g, "-").toLowerCase()}`;
  const common = {
    id,
    value,
    placeholder,
    "aria-invalid": Boolean(error),
    "aria-describedby": error || hint ? `${id}-note` : undefined,
    className: cn(INPUT_CLASS, multiline && "min-h-[120px] resize-y"),
  };
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <FieldLabel htmlFor={id} required={required}>
        {label}
      </FieldLabel>
      {multiline ? (
        <textarea {...common} rows={4} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input {...common} type={type} inputMode={inputMode} onChange={(e) => onChange(e.target.value)} />
      )}
      {(error || hint) && (
        <p id={`${id}-note`} className={cn("text-xs", error ? "font-medium text-[#b42318]" : "text-[#5c4b50]")}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  error,
  required,
  placeholder,
  options,
}: FieldProps & { placeholder?: string; options: [string, string][] }) {
  const id = `field-${label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <FieldLabel htmlFor={id} required={required}>
        {label}
      </FieldLabel>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        className={cn(INPUT_CLASS, "h-[50px] appearance-auto")}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
      {error && <p className="text-xs font-medium text-[#b42318]">{error}</p>}
    </div>
  );
}
