"use client";

import { cn } from "@/lib/utils";
import {
  ChipGroup,
  FileUpload,
  Group,
  Icon,
  Message,
  SelectField,
  TextareaField,
  TextField,
  type FormApi,
} from "./fields";
import {
  FIELD_OPTIONS,
  GENDER_OPTIONS,
  MAX_LENGTH,
  MIN_MOTIVATION,
  STATUS_OPTIONS,
} from "./validation";

const twoColumns = "grid items-start gap-x-4 gap-y-6 md:grid-cols-2 md:gap-y-5";

export function StepIdentity({ form }: { form: FormApi }) {
  const { status } = form.data;
  return (
    <>
      <Group
        id="status"
        title="Status kamu saat ini"
        className="gap-6 md:gap-4"
      >
        <p className="hidden text-sm leading-5 text-[#7d6a70] md:block">
          Pilih yang paling sesuai. Isian di bawah menyesuaikan pilihanmu.
        </p>
        <div className="flex flex-col gap-5">
          <div
            role="radiogroup"
            aria-labelledby="status-title"
            className="grid gap-3 md:grid-cols-3"
          >
            {STATUS_OPTIONS.map((option) => {
              const checked = status === option.value;
              return (
                <label
                  key={option.value}
                  className={cn(
                    "relative flex cursor-pointer items-start gap-3 rounded-[16px] border p-4 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-[#cf2a56]/40",
                    checked
                      ? "border-[#9b1b3d] bg-[#fdf0f3] ring-[0.5px] ring-[#9b1b3d] ring-inset"
                      : "border-[#eadfe2] bg-white hover:border-[#f5b8c6]",
                  )}
                >
                  <input
                    type="radio"
                    name="status"
                    value={option.value}
                    checked={checked}
                    onChange={() => form.update("status", option.value)}
                    className="sr-only"
                  />
                  <Icon name={checked ? "radio-on" : "radio-off"} />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-base leading-6 font-semibold">
                      {option.title}
                    </span>
                    <span className="text-sm leading-5 text-[#5c4b50]">
                      {option.desc}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>

          <div className="grid items-start gap-4 md:grid-cols-2">
            {status === "upnvj" && (
              <>
                <TextField
                  key="nim"
                  form={form}
                  name="nim"
                  label="NIM"
                  inputMode="numeric"
                  maxLength={15}
                  placeholder="2510512xxx"
                />
                <TextField
                  key="campusEmail"
                  form={form}
                  name="campusEmail"
                  label="Email kampus"
                  type="email"
                  placeholder="nama@mahasiswa.upnvj.ac.id"
                  helper="Dipakai untuk menyambungkan peran mentor ke akunmu."
                />
              </>
            )}
            {status === "other" && (
              <>
                <TextField
                  key="campusName"
                  form={form}
                  name="campusName"
                  label="Asal kampus"
                  placeholder="Contoh: Universitas Indonesia"
                  helper="Tulis nama lengkap kampus."
                />
                <TextField
                  key="semester"
                  form={form}
                  name="semester"
                  label="Semester"
                  inputMode="numeric"
                  maxLength={2}
                  placeholder="Contoh: 5"
                />
              </>
            )}
            {status === "working" && (
              <>
                <TextField
                  key="company"
                  form={form}
                  name="company"
                  label="Perusahaan / instansi"
                  autoComplete="organization"
                  placeholder="Contoh: PT Telkom Indonesia"
                />
                <TextField
                  key="jobRole"
                  form={form}
                  name="jobRole"
                  label="Peran / jabatan"
                  autoComplete="organization-title"
                  placeholder="Contoh: UI/UX Designer"
                />
              </>
            )}
          </div>
        </div>
      </Group>

      <Group id="identity" title="Data diri" className="gap-6 md:gap-4">
        <div className={twoColumns}>
          <TextField
            form={form}
            name="fullName"
            label="Nama lengkap"
            autoComplete="name"
            placeholder="Contoh: Rina Maharani"
            helper="Dipakai di profil dan sertifikat mentor."
            helperClassName="max-md:hidden"
          />
          <TextField
            form={form}
            name="email"
            label="Email pribadi yang aktif"
            type="email"
            autoComplete="email"
            placeholder="nama@gmail.com"
            helper={
              status === "upnvj"
                ? "Untuk kabar hasil peninjauan. Login tetap pakai akun kampus."
                : "Untuk kabar hasil peninjauan, dan dipakai login Google setelah disetujui."
            }
          />
          <TextField
            form={form}
            name="whatsapp"
            label="Nomor WhatsApp"
            type="tel"
            autoComplete="tel"
            maxLength={20}
            placeholder="081234567890"
          />
          <SelectField
            form={form}
            name="gender"
            label="Jenis kelamin"
            optional
            placeholder="Pilih (opsional)"
            options={GENDER_OPTIONS}
            helper="Hanya untuk statistik, tidak ditampilkan di profil."
          />
        </div>
      </Group>

      <Group
        id="photo-group"
        title="Foto profil"
        description="Tampil di direktori mentor. Wajah terlihat jelas, latar polos."
        headingClassName="max-md:hidden"
      >
        <FileUpload
          form={form}
          name="photo"
          kind="photo"
          title="Unggah foto profil"
          hint={
            <>
              <span className="md:hidden">JPG/PNG, maks. 2 MB.</span>
              <span className="max-md:hidden">
                JPG atau PNG, maks. 2 MB, rasio 1:1.
              </span>
            </>
          }
        />
      </Group>
    </>
  );
}

export function StepExpertise({ form }: { form: FormApi }) {
  return (
    <>
      <Group
        id="fields-group"
        title="Bidang yang ingin kamu bimbing"
        description="Pilih satu atau lebih."
      >
        <ChipGroup form={form} name="fields" options={FIELD_OPTIONS} />
      </Group>

      <Group id="motivation-group" title="Motivasi & pengalaman">
        <TextareaField
          form={form}
          name="motivation"
          label="Kenapa kamu ingin jadi mentor?"
          maxLength={MAX_LENGTH.long}
          placeholder="Ceritakan tim seperti apa yang ingin kamu bantu, dan di tahap apa."
          helper={`Minimal ${MIN_MOTIVATION} karakter.`}
        />
        <TextareaField
          form={form}
          name="achievements"
          label="Pengalaman lomba & prestasi"
          maxLength={MAX_LENGTH.long}
          placeholder="Contoh: Juara 2 UI/UX Competition FIK Fair 2025, Finalis Hackathon …"
          helper="Tulis nama lomba, tahun, dan hasilnya."
        />
      </Group>

      <Group id="proof-group" title="Bukti prestasi">
        <FileUpload
          form={form}
          name="proof"
          kind="pdf"
          title="Unggah bukti prestasi"
          hint="PDF, maks. 5 MB. Tarik file ke sini atau klik."
        />
        <TextField
          form={form}
          name="proofLink"
          label="Link LinkedIn atau portofolio"
          optional
          inputMode="url"
          autoComplete="url"
          maxLength={MAX_LENGTH.url}
          placeholder="https://"
          helper="Opsional. Bisa menggantikan unggahan kalau file terlalu besar."
        />
      </Group>
    </>
  );
}

export function StepDocuments({ form }: { form: FormApi }) {
  const consentError = form.errorFor("consent");
  return (
    <>
      <Group
        id="schedule-group"
        title="Jadwal tersedia dan link video call"
        description="Cantumkan ketersediaan dan link awal. Kamu bisa memperbarui slot dan link dari Dashboard Mentor setelah disetujui."
        className="gap-6 md:gap-8"
      >
        <TextField
          form={form}
          name="availability"
          label="Waktu yang biasanya tersedia"
          maxLength={MAX_LENGTH.availability}
          placeholder="Contoh: Sen–Rab 19.00–21.00 WIB"
          helper="Slot detail diatur di Ketersediaan setelah disetujui."
        />
        <TextField
          form={form}
          name="meetUrl"
          label="Link video call default"
          inputMode="url"
          autoComplete="url"
          maxLength={MAX_LENGTH.url}
          placeholder="https://meet.google.com/…"
          helper="Dipakai untuk sesi bila kamu tidak memasang link lain."
        />
      </Group>

      <Group id="cv-group" title="Dokumen">
        <FileUpload
          form={form}
          name="cv"
          kind="pdf"
          title="Unggah CV atau portofolio"
          hint="PDF, maks. 5 MB. Tarik file ke sini atau klik."
        />
      </Group>

      <Group id="consent-group" title="Persetujuan">
        <label className="flex cursor-pointer items-start gap-3">
          <span className="relative flex size-5 shrink-0">
            <input
              id="consent"
              name="consent"
              type="checkbox"
              required
              checked={form.data.consent}
              onChange={(event) =>
                form.update("consent", event.target.checked)
              }
              aria-invalid={Boolean(consentError)}
              aria-describedby={consentError ? "consent-message" : undefined}
              className="peer size-5 cursor-pointer appearance-none rounded-[6px] border border-[#eadfe2] bg-white outline-none checked:border-[#9b1b3d] checked:bg-[#9b1b3d] focus-visible:ring-3 focus-visible:ring-[#cf2a56]/40 aria-invalid:border-[#9b1c1c]"
            />
            <span className="pointer-events-none absolute inset-0 hidden items-center justify-center peer-checked:flex">
              <Icon name="check-box" />
            </span>
          </span>
          <span className="text-sm leading-5">
            Saya setuju data di formulir ini dipakai tim Veteran Achieve untuk
            memverifikasi pengajuan mentor.
          </span>
        </label>
        <Message id="consent" error={consentError} />
      </Group>
    </>
  );
}
