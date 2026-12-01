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
import { cn } from "@/lib/utils";
import CancelDialog from "./CancelDialog";
import { Icon, pillClass, type FormApi } from "./fields";
import Stepper from "./Stepper";
import { StepExpertise, StepIdentity, StepSchedule } from "./steps";
import SuccessCard from "./SuccessCard";
import {
  createEmptyApplication,
  isDirty,
  STEP_TITLES,
  validateStep,
  type MentorApplication,
  type Step,
} from "./validation";

// TODO: simulasi. Data dan file belum dikirim ke mana pun. Ganti dengan
// POST /api/mentor-applications (multipart) setelah endpoint-nya tersedia.
function submitMentorApplication() {
  return new Promise<void>((resolve) => setTimeout(resolve, 1500));
}

const CHECKLIST = [
  "CV atau portofolio (PDF, maks. 5 MB)",
  "Bukti prestasi: sertifikat atau link",
  "Jadwal luang untuk sesi bimbingan",
  "Link video call (Google Meet / Zoom)",
];

type Status = "editing" | "submitting" | "success" | "failed";

export default function ApplyMentorFlow() {
  const router = useRouter();
  const [data, setData] = useState(createEmptyApplication);
  const [step, setStep] = useState<Step>(1);
  const [status, setStatus] = useState<Status>("editing");
  const [attempted, setAttempted] = useState<Partial<Record<Step, boolean>>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [confirmingCancel, setConfirmingCancel] = useState(false);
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
    ) => setData((prev) => ({ ...prev, [key]: value })),
    // Kolom kosong baru ditegur saat menekan Lanjut, bukan saat sekadar dilewati.
    markTouched: (key, value) => {
      if (value.trim()) setTouched((prev) => ({ ...prev, [key]: true }));
    },
    errorFor: (key) =>
      attempted[step] || touched[key] ? errors[key] : undefined,
  };

  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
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
    },
    [],
  );

  // Di mobile, tombol sticky bisa menutupi kolom yang baru difokuskan.
  function revealFocused(event: FocusEvent<HTMLFormElement>) {
    const bar = actionsRef.current;
    if (!bar || bar.contains(event.target)) return;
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setAttempted((prev) => ({ ...prev, [step]: true }));

    const firstInvalid = Object.keys(errors)[0];
    if (firstInvalid) {
      const element = document.getElementById(firstInvalid);
      element?.scrollIntoView({ block: "center" });
      element?.focus({ preventScroll: true });
      return;
    }

    if (step < 3) {
      setStep((step + 1) as Step);
      return;
    }

    setStatus("submitting");
    try {
      await submitMentorApplication();
      setStatus("success");
    } catch {
      setStatus("failed");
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
          src="/img/mentor/mascot-laptop.png"
          alt=""
          width={99}
          height={83}
          className="pointer-events-none absolute top-10 -right-1.5 h-[82.5px] w-[99px] object-contain max-[374px]:hidden md:hidden"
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
          className="min-w-0 flex-1 scroll-mt-28 rounded-[20px] border border-[#eadfe2] bg-white px-5 py-6 shadow-[0_40px_80px_-16px_rgba(176,18,63,0.14),0_16px_32px_-6px_rgba(176,18,63,0.1),0_2px_4px_rgba(42,10,20,0.06)] md:rounded-[24px] md:p-10"
        >
          <fieldset
            disabled={isSubmitting}
            className="flex min-w-0 flex-col gap-6 md:gap-8"
          >
            <Stepper step={step} />

            {step === 1 && <StepIdentity form={form} />}
            {step === 2 && <StepExpertise form={form} />}
            {step === 3 && <StepSchedule form={form} />}

            {status === "failed" && (
              <p role="alert" className="text-sm text-[#9b1c1c]">
                Pengajuan gagal terkirim. Periksa koneksimu lalu coba lagi.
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
                  onClick={() =>
                    isDirty(data) ? setConfirmingCancel(true) : discard()
                  }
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
            src="/img/mentor/mascot-laptop.png"
            alt=""
            width={220}
            height={183}
            className="h-[183px] w-[220px] object-contain"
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
