// Pilihan dan teks mengikuti desain Figma "Apply Mentor" (node 67:722, 67:900, 67:1045).

export const STEP_TITLES = [
  "Data diri",
  "Keahlian & pengalaman",
  "Jadwal & dokumen",
] as const;

export type Step = 1 | 2 | 3;

export const STATUS_OPTIONS = [
  { value: "upnvj", title: "Mahasiswa UPNVJ", desc: "Isi NIM & email kampus" },
  { value: "other", title: "Mahasiswa kampus lain", desc: "Isi kampus & semester" },
  { value: "working", title: "Bekerja / praktisi", desc: "Isi peran & perusahaan" },
] as const;

export type MentorStatus = (typeof STATUS_OPTIONS)[number]["value"];

export const GENDER_OPTIONS = [
  { value: "Laki-laki", label: "Laki-laki" },
  { value: "Perempuan", label: "Perempuan" },
  { value: "Tidak ingin menyebutkan", label: "Tidak ingin menyebutkan" },
];

export const FIELD_OPTIONS = [
  "UI/UX Design",
  "Programming",
  "Business Plan",
  "Karya Tulis Ilmiah",
  "Desain Grafis",
  "Data & Analitik",
  "Public Speaking",
];

export const DAY_OPTIONS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

export const TIME_OPTIONS = [
  { value: "pagi", label: "Pagi (08.00–11.00)", range: "08.00–11.00" },
  { value: "siang", label: "Siang (13.00–16.00)", range: "13.00–16.00" },
  { value: "sore", label: "Sore (16.00–18.00)", range: "16.00–18.00" },
  { value: "malam", label: "Malam (19.00–21.00)", range: "19.00–21.00" },
];

export const MIN_MOTIVATION = 50;
const MIN_ACHIEVEMENTS = 10;

export const MAX_LENGTH = { short: 100, long: 1000, url: 300 } as const;

export type FileKind = "photo" | "pdf";

const FILE_RULES = {
  photo: {
    maxMb: 2,
    types: ["image/jpeg", "image/png"],
    extension: /\.(jpe?g|png)$/i,
    typeError: "Format harus JPG atau PNG.",
    sizeError: "File lebih dari 2 MB. Kompres dulu fotonya.",
  },
  pdf: {
    maxMb: 5,
    types: ["application/pdf"],
    extension: /\.pdf$/i,
    typeError: "Format harus PDF.",
    sizeError: "File lebih dari 5 MB. Kompres atau pakai link.",
  },
};

export type MentorApplication = {
  status: MentorStatus;
  nim: string;
  campusEmail: string;
  campusName: string;
  semester: string;
  company: string;
  jobRole: string;
  fullName: string;
  email: string;
  whatsapp: string;
  gender: string;
  photo: File | null;
  fields: string[];
  motivation: string;
  achievements: string;
  proof: File | null;
  proofLink: string;
  days: string[];
  timeSlot: string;
  meetUrl: string;
  cv: File | null;
  consent: boolean;
};

/** Kunci error sama dengan `id` elemen input, supaya bisa langsung difokuskan. */
export type FormErrors = Record<string, string>;

export function createEmptyApplication(): MentorApplication {
  return {
    status: "upnvj",
    nim: "",
    campusEmail: "",
    campusName: "",
    semester: "",
    company: "",
    jobRole: "",
    fullName: "",
    email: "",
    whatsapp: "",
    gender: "",
    photo: null,
    fields: [],
    motivation: "",
    achievements: "",
    proof: null,
    proofLink: "",
    days: [],
    timeSlot: "",
    meetUrl: "",
    cv: null,
    consent: false,
  };
}

export function isDirty(data: MentorApplication) {
  const empty = createEmptyApplication();
  return (Object.keys(empty) as (keyof MentorApplication)[]).some((key) => {
    const value = data[key];
    if (typeof value === "string") return value.trim() !== empty[key];
    if (Array.isArray(value)) return value.length > 0;
    return value !== empty[key];
  });
}

/** Menerima tautan dengan atau tanpa "https://". Skema selain http(s) ditolak. */
export function parseLink(value: string): URL | null {
  const text = value.trim();
  if (!text || /\s/.test(text)) return null;
  const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(text);
  if (hasScheme && !/^https?:/i.test(text)) return null;
  try {
    const url = new URL(hasScheme ? text : `https://${text}`);
    if (url.username || url.password) return null;
    // Wajib punya domain lengkap, misalnya "nama.com".
    return /[^.]\.[^.]/.test(url.hostname) ? url : null;
  } catch {
    return null;
  }
}

function isMeetingLink(value: string) {
  const url = parseLink(value);
  if (!url || url.pathname.length < 2) return false;
  const host = url.hostname;
  return (
    host === "meet.google.com" || host === "zoom.us" || host.endsWith(".zoom.us")
  );
}

function isWhatsAppNumber(value: string) {
  const digits = value.replace(/[\s().-]/g, "");
  // Nomor Indonesia (08…, 628…, +628…) atau nomor internasional berawalan +.
  return /^(\+62|62|0)8\d{7,11}$/.test(digits) || /^\+(?!62)\d{8,15}$/.test(digits);
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function checkFile(
  file: Pick<File, "name" | "size" | "type">,
  kind: FileKind,
): string | null {
  const rule = FILE_RULES[kind];
  // Sebagian browser tidak mengisi `type`, jadi cek ekstensinya.
  const typeOk = file.type
    ? rule.types.includes(file.type)
    : rule.extension.test(file.name);
  if (!typeOk) return rule.typeError;
  if (file.size === 0) return "File kosong. Pilih file lain.";
  if (file.size > rule.maxMb * 1024 * 1024) return rule.sizeError;
  return null;
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB`;
}

export function scheduleSummary({ days, timeSlot }: MentorApplication) {
  const orderedDays = DAY_OPTIONS.filter((day) => days.includes(day)).join(", ");
  const time = TIME_OPTIONS.find((option) => option.value === timeSlot);
  return [orderedDays, time?.range].filter(Boolean).join(" · ");
}

// Urutan pengecekan mengikuti urutan tampilan: error pertama = kolom yang difokuskan.
export function validateStep(step: Step, data: MentorApplication): FormErrors {
  const errors: FormErrors = {};
  const require = (key: keyof MentorApplication, ok: boolean, message: string) => {
    if (!ok) errors[key] = message;
  };
  const text = (key: keyof MentorApplication) => String(data[key]).trim();

  if (step === 1) {
    if (data.status === "upnvj") {
      require("nim", /^\d{8,15}$/.test(text("nim")), "Isi NIM dengan angka saja.");
      require(
        "campusEmail",
        /^[^\s@]+@mahasiswa\.upnvj\.ac\.id$/i.test(text("campusEmail")),
        "Gunakan email @mahasiswa.upnvj.ac.id.",
      );
    } else if (data.status === "other") {
      require("campusName", text("campusName").length >= 3, "Tulis nama lengkap kampus.");
      require(
        "semester",
        /^([1-9]|1[0-4])$/.test(text("semester")),
        "Isi semester dengan angka 1–14.",
      );
    } else {
      require("company", text("company").length >= 2, "Isi nama perusahaan atau instansi.");
      require("jobRole", text("jobRole").length >= 2, "Isi peran atau jabatanmu.");
    }
    require("fullName", text("fullName").length >= 2, "Isi nama lengkapmu.");
    require("email", EMAIL.test(text("email")), "Format belum benar. Contoh: nama@gmail.com");
    require(
      "whatsapp",
      isWhatsAppNumber(text("whatsapp")),
      "Format belum benar. Contoh: 081234567890",
    );
  }

  if (step === 2) {
    require("fields", data.fields.length > 0, "Pilih minimal satu bidang.");
    require(
      "motivation",
      text("motivation").length >= MIN_MOTIVATION,
      `Tulis minimal ${MIN_MOTIVATION} karakter.`,
    );
    require(
      "achievements",
      text("achievements").length >= MIN_ACHIEVEMENTS,
      "Tulis nama lomba, tahun, dan hasilnya.",
    );
    // Bukti boleh berupa file atau tautan.
    require(
      "proof",
      Boolean(data.proof || text("proofLink")),
      "Unggah bukti prestasi atau isi tautan di bawah.",
    );
    require(
      "proofLink",
      !text("proofLink") || Boolean(parseLink(data.proofLink)),
      "Tautan belum benar. Contoh: https://linkedin.com/in/nama",
    );
  }

  if (step === 3) {
    require("days", data.days.length > 0, "Pilih minimal satu hari.");
    require("timeSlot", Boolean(data.timeSlot), "Pilih rentang waktu.");
    require("meetUrl", isMeetingLink(data.meetUrl), "Isi tautan Google Meet atau Zoom.");
    // Tautan portofolio di langkah 2 boleh menggantikan file CV.
    require(
      "cv",
      Boolean(data.cv || parseLink(data.proofLink)),
      "Unggah CV (PDF) atau isi tautan portofolio di langkah 2.",
    );
    require("consent", data.consent, "Centang persetujuan untuk mengirim pengajuan.");
  }

  return errors;
}
