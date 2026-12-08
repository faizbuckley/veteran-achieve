/* eslint-disable @next/next/no-img-element */
"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { submitMentorApplication } from "@/lib/mentor-applications";
import { ApiError } from "@/lib/profile";
import { cn } from "@/lib/utils";
import CancelDialog from "./CancelDialog";
import { Icon, pillClass, type FormApi } from "./fields";
import Stepper from "./Stepper";
import { StepDocuments, StepExpertise, StepIdentity } from "./steps";
import SuccessCard from "./SuccessCard";
import {
  createEmptyApplication,
  firstFieldWithError,
  isDirty,
  STEP_TITLES,
  toFormData,
  validateStep,
  type FormErrors,
  type MentorApplication,
  type Step,
} from "./validation";

const NETWORK_ERROR = "Pengajuan gagal terkirim. Periksa koneksimu lalu coba lagi.";

// Pesan untuk pengguna dari error API; 400 per-isian ditangani terpisah.
function failureMessage(error: unknown) {
  if (!(error instanceof ApiError)) return NETWORK_ERROR;
  if (error.status === 400) return "Ada isian yang perlu diperbaiki. Periksa kolom yang ditandai.";
  if (error.status === 409 || error.status === 429) return `${error.message}.`;
  if (error.status >= 500) return "Server sedang bermasalah. Coba lagi beberapa saat lagi.";
  return error.message || NETWORK_ERROR;
}

const backLinkClass =
  "h-9 gap-2 self-start rounded-full! px-4 text-sm leading-5 font-semibold text-[#9b1b3d] transition-colors hover:bg-[#fdf0f3] hover:text-[#9b1b3d] focus-visible:border-[#cf2a56] focus-visible:ring-[#cf2a56]/30";

const CHECKLIST = [
  "CV atau portofolio (PDF, maks. 5 MB)",
  "Bukti prestasi: sertifikat atau link",
];

type Status = "editing" | "submitting" | "success";

export default function ApplyMentorFlow() {
  const router = useRouter();
  const [data, setData] = useState(createEmptyApplication);
  const [step, setStep] = useState<Step>(1);
  const [status, setStatus] = useState<Status>("editing");
  const [attempted, setAttempted] = useState<Partial<Record<Step, boolean>>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  // Error per isian dari server (400), hilang begitu isiannya diubah.
  const [serverErrors, setServerErrors] = useState<FormErrors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const pendingFocus = useRef<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const shownStep = useRef<Step>(1);
  const resetOnLeave = useRef(false);

  const errors = validateStep(step, data);
  const errorCount = Object.keys(errors).length;
  const isSubmitting = status === "submitting";

  const form: FormApi = {
    data,
    update: <K extends keyof MentorApplication>(
      key: K,
      value: MentorApplication[K],
    ) => {
      setData((prev) => ({ ...prev, [key]: value }));
      if (serverErrors[key]) {
        setServerErrors((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
      }
    },
    // Kolom kosong baru ditegur saat menekan Lanjut, bukan saat sekadar dilewati.
    markTouched: (key, value) => {
      if (value.trim()) setTouched((prev) => ({ ...prev, [key]: true }));
    },
    errorFor: (key) =>
      (attempted[step] || touched[key] ? errors[key] : undefined) ??
      serverErrors[key],
  };

  function focusField(id: string) {
    const element = document.getElementById(id);
    element?.scrollIntoView({ block: "center" });
    element?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    // Kembali ke langkah yang ditolak server: langsung ke kolom yang salah.
    if (pendingFocus.current) {
      focusField(pendingFocus.current);
      pendingFocus.current = null;
      return;
    }
    formRef.current?.scrollIntoView({ block: "start" });
    formRef.current?.querySelector("h2")?.focus({ preventScroll: true });
  }, [step]);

  // Next.js menyimpan state halaman setelah pindah rute. Kalau pengguna
  // membatalkan atau sudah selesai, form harus kosong saat dibuka lagi.
  useLayoutEffect(
    () => () => {
      if (!resetOnLeave.current) return;
      resetOnLeave.current = false;
      shownStep.current = 1;
      setData(createEmptyApplication());
      setStep(1);
      setStatus("editing");
      setAttempted({});
      setTouched({});
      setServerErrors({});
      setFailure(null);
    },
    [],
  );

  // Di mobile, tombol sticky bisa menutupi kolom yang baru difokuskan.
  function revealFocused(event: FocusEvent<HTMLFormElement>) {
    const bar = actionsRef.current;
    if (!bar || bar.contains(event.target)) return;
    // Fokus di dalam dialog konfirmasi tidak boleh menggulir form di belakangnya.
    if (event.target.closest("dialog")) return;
    if (getComputedStyle(bar).position !== "sticky") return;
    // Radio, chip, dan file disembunyikan; yang terlihat adalah label-nya.
    const visible = event.target.closest("label") ?? event.target;
    if (visible.getBoundingClientRect().bottom > bar.getBoundingClientRect().top)
      visible.scrollIntoView({ block: "center" });
  }

  function discard() {
    resetOnLeave.current = true;
    setConfirmingCancel(false);
    router.push("/");
  }

  function leave() {
    if (isDirty(data)) setConfirmingCancel(true);
    else discard();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setAttempted((prev) => ({ ...prev, [step]: true }));

    const firstInvalid = Object.keys(errors)[0];
    if (firstInvalid) {
      focusField(firstInvalid);
      return;
    }

    if (step < 3) {
      setFailure(null);
      setStep((step + 1) as Step);
      return;
    }

    setStatus("submitting");
    setFailure(null);
    try {
      await submitMentorApplication(toFormData(data));
      setServerErrors({});
      setStatus("success");
    } catch (error) {
      setStatus("editing");
      setFailure(failureMessage(error));
      const fields = error instanceof ApiError ? error.fields : {};
      setServerErrors(fields);
      // Buka langkah pertama yang punya error lalu fokus ke kolomnya.
      const first = firstFieldWithError(fields);
      if (!first) return;
      if (first.step === step) {
        requestAnimationFrame(() => focusField(first.key));
      } else {
        pendingFocus.current = first.key;
        setStep(first.step);
      }
    }
  }

  if (status === "success") {
    return (
      <SuccessCard
        data={data}
        onLeave={() => {
          resetOnLeave.current = true;
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6 md:gap-10">
      {step === 1 && (
        <Button
          type="button"
          variant="ghost"
          onClick={leave}
          className={backLinkClass}
        >
          <Icon name="chevron-left" />
          Kembali
        </Button>
      )}

      {/* Kepala halaman */}
      <div className="relative flex flex-col gap-2 md:gap-3">
        <nav
          aria-label="Breadcrumb"
          className="hidden gap-1.5 text-sm leading-5 text-[#7d6a70] md:flex"
        >
          <Link href="/" className="hover:text-[#7a1530]">
            Beranda
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-[#7a1530]">
            Jadi Mentor
          </span>
        </nav>
        <p className="font-display text-[13px] leading-4 font-medium tracking-[0.08em] text-[#9b1b3d] uppercase md:hidden">
          Jadi Mentor
        </p>
        <h1 className="text-[28px] leading-9 font-bold tracking-[-0.14px] md:text-[40px] md:leading-[48px] md:tracking-[-0.4px]">
          Daftar jadi mentor
        </h1>
        <p className="max-w-[236px] text-base leading-6 text-[#5c4b50] md:hidden">
          Tiga langkah singkat, lalu admin meninjau pengajuanmu.
        </p>
        <p className="hidden max-w-[720px] text-lg leading-7 text-[#5c4b50] md:block">
          Bagikan pengalaman lombamu ke tim lain. Isi tiga langkah singkat ini,
          lalu admin akan meninjau pengajuanmu.
        </p>
        <img
          src="/img/mentor/eve-laptop.png"
          alt=""
          width={89}
          height={89}
          className="pointer-events-none absolute top-8 -right-px size-[89px] object-contain max-[374px]:hidden md:hidden"
        />
      </div>

      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <form
          ref={formRef}
          noValidate
          onSubmit={handleSubmit}
          onFocus={revealFocused}
          aria-label="Formulir pendaftaran mentor"
          aria-busy={isSubmitting}
          className="min-w-0 flex-1 scroll-mt-28 rounded-[20px] border border-[#eadfe2] bg-white px-5 py-6 shadow-[0_40px_80px_-16px_rgba(176,18,63,0.14),0_16px_32px_-6px_rgba(176,18,63,0.1),0_2px_4px_rgba(42,10,20,0.06)] md:rounded-[24px] md:p-10 lg:max-xl:px-6"
        >
          <fieldset
            disabled={isSubmitting}
            className="flex min-w-0 flex-col gap-6 md:gap-8"
          >
            <Stepper step={step} />

            {step === 1 && <StepIdentity form={form} />}
            {step === 2 && <StepExpertise form={form} />}
            {step === 3 && <StepDocuments form={form} />}

            {failure && (
              <p
                role="alert"
                className="flex items-start gap-1.5 rounded-[12px] border border-[#f1b5b5] bg-[#fdecec] px-4 py-3 text-sm leading-5 font-medium text-[#9b1c1c]"
              >
                <Icon name="circle-alert" />
                {failure}
              </p>
            )}
            <p role="alert" className="sr-only">
              {attempted[step] && errorCount > 0
                ? `Masih ada ${errorCount} isian yang perlu diperbaiki.`
                : ""}
            </p>

            {/* Aksi: menempel di bawah layar pada mobile */}
            <div ref={actionsRef} className="flex flex-col-reverse gap-2 border-[#eadfe2] max-md:sticky max-md:bottom-0 max-md:-mx-5 max-md:-mb-6 max-md:rounded-b-[20px] max-md:bg-white max-md:px-5 max-md:pt-3 max-md:pb-6 max-md:before:pointer-events-none max-md:before:absolute max-md:before:inset-x-0 max-md:before:bottom-full max-md:before:h-4 max-md:before:bg-linear-to-t max-md:before:from-white md:flex-row md:items-center md:justify-between md:border-t md:pt-6">
              {step === 1 ? (
                <Button
                  key="cancel"
                  type="button"
                  variant="ghost"
                  onClick={leave}
                  className={pillClass.ghost}
                >
                  Batal
                </Button>
              ) : (
                <Button
                  key="back"
                  type="button"
                  variant="ghost"
                  onClick={() => setStep((step - 1) as Step)}
                  className={cn(
                    pillClass.secondary,
                    "max-md:border-transparent",
                  )}
                >
                  <Icon name="chevron-left-md" />
                  Kembali
                </Button>
              )}
              <div className="flex items-center gap-3">
                <p
                  aria-live="polite"
                  className="text-xs leading-4 font-medium text-[#7d6a70] max-md:sr-only"
                >
                  Langkah {step} dari {STEP_TITLES.length}
                </p>
                <Button
                  type="submit"
                  variant="ghost"
                  className={cn(pillClass.primary, "max-md:w-full")}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 aria-hidden="true" className="animate-spin" />
                      Mengirim pengajuan…
                    </>
                  ) : (
                    <>
                      {step === 3 ? "Kirim pengajuan" : "Lanjut"}
                      <Icon name="arrow-right" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </fieldset>
        </form>

        <aside
          aria-labelledby="checklist-title"
          className="hidden flex-col gap-5 rounded-[24px] border border-[#f8d3b8] bg-[#fdf4ec] px-7 pt-7 md:flex lg:w-[300px] lg:shrink-0 xl:w-[360px]"
        >
          <h2 id="checklist-title" className="text-xl leading-7 font-medium">
            Yang perlu kamu siapkan
          </h2>
          <ul className="flex flex-col gap-5">
            {CHECKLIST.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm leading-5">
                <Icon name="check-list" />
                {item}
              </li>
            ))}
          </ul>
          <p className="max-w-[300px] text-sm leading-5 text-[#5c4b50]">
            Selama pengajuan ditinjau, akunmu tetap bisa dipakai seperti biasa.
            Kabar persetujuan dikirim lewat email.
          </p>
          <img
            src="/img/mentor/eve-laptop.png"
            alt=""
            width={198}
            height={198}
            className="size-[198px] object-contain"
          />
        </aside>
      </div>

      <CancelDialog
        open={confirmingCancel}
        onKeep={() => setConfirmingCancel(false)}
        onDiscard={discard}
      />
    </div>
  );
}
