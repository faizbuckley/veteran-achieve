"use client";

import { useState } from "react";
import { MAX_FIELDS } from "@/app/apply-mentor/validation";
import { useAuth } from "@/context/AuthContext";
import { reloadMentor } from "@/hooks/useMentorDashboard";
import { useMentorQuery } from "@/hooks/useMentorQuery";
import { isMentor } from "@/lib/mentor-dashboard";
import {
  FieldError,
  getMentorProfile,
  saveMentorProfile,
  type MentorProfile,
  type ProfilePatch,
} from "@/lib/mentor-portal";

export const BIO_MAX = 200;
const BIO_MIN = 10;

export interface MentorDraft {
  name: string;
  bio: string;
  expertise: string[];
  bankName: string;
  bankAccountNo: string;
  bankAccountHolder: string;
}

export type MentorErrors = Partial<Record<keyof MentorDraft, string>>;

const toDraft = (p: MentorProfile): MentorDraft => ({
  name: p.name,
  bio: p.bio,
  expertise: p.expertise,
  bankName: p.bank.name ?? "",
  bankAccountNo: p.bank.accountNo ?? "",
  bankAccountHolder: p.bank.holder ?? "",
});

/** Aturan sama dengan server; server tetap memvalidasi ulang. */
function validate(d: MentorDraft, hasBank: boolean): MentorErrors {
  const errors: MentorErrors = {};
  if (d.name.trim().length < 2) errors.name = "Isi nama tampilan, minimal 2 karakter.";
  if (d.bio.trim().length < BIO_MIN) errors.bio = `Tulis bio minimal ${BIO_MIN} karakter.`;
  else if (d.bio.trim().length > BIO_MAX) errors.bio = `Bio maksimal ${BIO_MAX} karakter.`;
  if (d.expertise.length === 0) errors.expertise = "Pilih minimal satu bidang.";
  else if (d.expertise.length > MAX_FIELDS) errors.expertise = `Pilih maksimal ${MAX_FIELDS} bidang.`;
  else if (d.expertise.some((f) => f.trim().length < 2)) errors.expertise = "Nama bidang minimal 2 karakter.";
  const bank = [d.bankName, d.bankAccountNo, d.bankAccountHolder].map((v) => v.trim());
  // Rekening yang sudah tersimpan tidak bisa dikosongkan, hanya diganti.
  if (hasBank || bank.some(Boolean)) {
    if (!bank[0]) errors.bankName = "Isi nama bank atau e-wallet.";
    if (!/^\d{5,30}$/.test(bank[1]!)) errors.bankAccountNo = "Nomor rekening hanya angka, 5 sampai 30 digit.";
    if (!bank[2]) errors.bankAccountHolder = "Isi nama pemilik rekening.";
  }
  return errors;
}

const noProfile = () => Promise.resolve(null);

/** Isian bagian mentor di halaman Edit profil. Akun bukan mentor tidak memuat apa pun. */
export function useMentorForm() {
  const { user } = useAuth();
  const enabled = isMentor(user);
  const query = useMentorQuery<MentorProfile | null>(enabled ? getMentorProfile : noProfile);
  const [edits, setEdits] = useState<Partial<MentorDraft>>({});
  const [errors, setErrors] = useState<MentorErrors>({});

  const profile = query.state.status === "ready" ? query.state.data : null;
  const saved = profile ? toDraft(profile) : null;
  const draft = saved ? { ...saved, ...edits } : null;
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  function set<K extends keyof MentorDraft>(key: K, value: MentorDraft[K]) {
    setEdits((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  /** Hanya memeriksa kalau ada yang diubah, supaya tidak menahan simpan data mahasiswa. */
  function check(): boolean {
    const found = dirty && draft ? validate(draft, Boolean(saved?.bankName)) : {};
    setErrors(found);
    return Object.keys(found).length === 0;
  }

  /** Mengembalikan pesan kesalahan, atau null bila tersimpan. */
  async function save(): Promise<string | null> {
    if (!dirty || !draft) return null;
    const bankFilled = Boolean(draft.bankName.trim() || draft.bankAccountNo.trim() || draft.bankAccountHolder.trim());
    const patch: ProfilePatch = {
      name: draft.name.trim(),
      bio: draft.bio.trim(),
      expertise: draft.expertise,
      ...(bankFilled && {
        bankName: draft.bankName.trim(),
        bankAccountNo: draft.bankAccountNo.trim(),
        bankAccountHolder: draft.bankAccountHolder.trim(),
      }),
    };
    try {
      await saveMentorProfile(patch);
    } catch (error) {
      if (error instanceof FieldError) setErrors(error.fields as MentorErrors);
      return error instanceof Error ? error.message : "Profil mentor belum tersimpan. Coba lagi.";
    }
    setEdits({});
    query.reload();
    await reloadMentor();
    return null;
  }

  return { enabled, query, profile, draft, errors, dirty, set, check, save };
}

export type MentorForm = ReturnType<typeof useMentorForm>;
