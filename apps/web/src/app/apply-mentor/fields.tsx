/* eslint-disable @next/next/no-img-element */
"use client";

import {
  useRef,
  useState,
  type ComponentProps,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Select } from "@base-ui/react/select";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import ConfirmDialog from "./ConfirmDialog";
import {
  checkFile,
  FIELD_NAME_LENGTH,
  formatFileSize,
  type FileKind,
  type MentorApplication,
} from "./validation";

export type FormApi = {
  data: MentorApplication;
  update: <K extends keyof MentorApplication>(
    key: K,
    value: MentorApplication[K],
  ) => void;
  markTouched: (key: string, value: string) => void;
  errorFor: (key: string) => string | undefined;
};

type TextKey = {
  [K in keyof MentorApplication]: MentorApplication[K] extends string ? K : never;
}[keyof MentorApplication];

// Dipindah ke ./buttons supaya ConfirmDialog bisa memakainya tanpa import melingkar.
export { pillClass } from "./buttons";

const inputClass =
  "w-full rounded-[12px] border border-[#eadfe2] bg-white pr-3 pl-4 text-base leading-6 text-[#1c1316] outline-none transition-[border-color,box-shadow] placeholder:text-[#7d6a70] focus-visible:border-[#cf2a56] focus-visible:ring-3 focus-visible:ring-[#cf2a56]/20 aria-invalid:border-[1.5px] aria-invalid:border-[#9b1c1c] aria-invalid:focus-visible:ring-[#9b1c1c]/20 disabled:cursor-not-allowed disabled:opacity-60";

export function Icon({ name }: { name: string }) {
  // Ukuran mengikuti atribut width/height bawaan SVG-nya.
  return <img src={`/img/mentor/${name}.svg`} alt="" className="shrink-0" />;
}

export function Group({
  id,
  title,
  description,
  children,
  className,
  headingClassName,
}: {
  id: string;
  title: string;
  description?: string;
  children?: ReactNode;
  className?: string;
  headingClassName?: string;
}) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      className={cn("flex min-w-0 flex-col gap-4", className)}
    >
      <h2
        id={`${id}-title`}
        tabIndex={-1}
        className={cn(
          "text-xl leading-7 font-medium outline-none",
          headingClassName,
        )}
      >
        {title}
      </h2>
      {description && (
        <p className={cn("text-sm leading-5 text-[#7d6a70]", headingClassName)}>
          {description}
        </p>
      )}
      {children}
    </section>
  );
}

export function Message({
  id,
  error,
  helper,
  className,
}: {
  id: string;
  error?: string;
  helper?: string;
  className?: string;
}) {
  if (error) {
    return (
      <p
        id={`${id}-message`}
        className="flex items-center gap-1.5 text-xs leading-4 font-medium text-[#9b1c1c]"
      >
        <Icon name="circle-alert" />
        {error}
      </p>
    );
  }
  if (!helper) return null;
  return (
    <p
      id={`${id}-message`}
      className={cn("text-xs leading-4 font-medium text-[#7d6a70]", className)}
    >
      {helper}
    </p>
  );
}

function Label({
  htmlFor,
  required,
  children,
}: {
  htmlFor: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="flex gap-1.5 text-sm leading-5 font-semibold"
    >
      {children}
      {required && (
        <span aria-hidden="true" className="text-[#cf2a56]">
          *
        </span>
      )}
    </label>
  );
}

type FieldBaseProps = {
  form: FormApi;
  name: TextKey;
  label: string;
  helper?: string;
  helperClassName?: string;
  optional?: boolean;
};

function useTextControl({ form, name, helper, optional }: FieldBaseProps) {
  const value = form.data[name] as string;
  const error = form.errorFor(name);
  return {
    error,
    control: {
      id: name,
      name,
      value,
      required: !optional,
      "aria-invalid": Boolean(error),
      "aria-describedby": error || helper ? `${name}-message` : undefined,
      onChange: (event: { target: { value: string } }) =>
        form.update(name, event.target.value as MentorApplication[TextKey]),
      onBlur: () => form.markTouched(name, value),
    },
  };
}

export function TextField({
  form,
  name,
  label,
  helper,
  helperClassName,
  optional,
  ...input
}: FieldBaseProps & Omit<ComponentProps<"input">, "name" | "form">) {
  const { error, control } = useTextControl({
    form,
    name,
    label,
    helper,
    optional,
  });
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={name} required={!optional}>
        {label}
      </Label>
      <input
        type="text"
        maxLength={100}
        {...input}
        {...control}
        className={cn(inputClass, "h-12")}
      />
      <Message
        id={name}
        error={error}
        helper={helper}
        className={helperClassName}
      />
    </div>
  );
}

export function TextareaField({
  form,
  name,
  label,
  helper,
  ...textarea
}: FieldBaseProps & Omit<ComponentProps<"textarea">, "name" | "form">) {
  const { error, control } = useTextControl({ form, name, label, helper });
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={name} required>
        {label}
      </Label>
      <textarea
        {...textarea}
        {...control}
        className={cn(inputClass, "block h-[120px] min-h-[120px] resize-y py-3")}
      />
      <Message id={name} error={error} helper={helper} />
    </div>
  );
}

export function SelectField({
  form,
  name,
  label,
  helper,
  optional,
  placeholder,
  options,
}: FieldBaseProps & {
  placeholder: string;
  options: { value: string; label: string }[];
}) {
  const value = form.data[name] as string;
  const error = form.errorFor(name);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={name} required={!optional}>
        {label}
      </Label>
      <Select.Root
        items={options}
        value={value || null}
        onValueChange={(next: string | null) =>
          form.update(name, (next ?? "") as MentorApplication[TextKey])
        }
      >
        <Select.Trigger
          id={name}
          aria-invalid={Boolean(error)}
          aria-describedby={error || helper ? `${name}-message` : undefined}
          className={cn(
            inputClass,
            "flex h-12 cursor-pointer items-center gap-2 text-left",
          )}
        >
          <Select.Value
            placeholder={placeholder}
            className="min-w-0 flex-1 truncate data-placeholder:text-[#7d6a70]"
          />
          <Select.Icon className="flex">
            <Icon name="chevron-down" />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner
            alignItemWithTrigger={false}
            sideOffset={6}
            className="z-50 outline-none"
          >
            <Select.Popup className="w-(--anchor-width) rounded-[14px] border border-[#f2d4dd] bg-white p-1.5 font-normal shadow-[0_16px_32px_-8px_rgba(176,18,63,0.18)] outline-none transition-[opacity,translate] data-ending-style:-translate-y-1 data-ending-style:opacity-0 data-starting-style:-translate-y-1 data-starting-style:opacity-0 motion-reduce:transition-none">
              <Select.List className="flex flex-col gap-0.5">
                {options.map((option) => (
                  <Select.Item
                    key={option.value}
                    value={option.value}
                    className="cursor-pointer rounded-[10px] px-3.5 py-[11px] text-[15px] text-[#1c1316] outline-none select-none data-highlighted:bg-[#fdf0f3] data-selected:bg-[#fce4eb] data-selected:font-semibold data-selected:text-[#7a1530]"
                  >
                    <Select.ItemText>{option.label}</Select.ItemText>
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      <Message id={name} error={error} helper={helper} />
    </div>
  );
}

const chipClass =
  "flex h-[38px] items-center gap-1.5 rounded-full border border-[#eadfe2] bg-white px-3.5 text-sm leading-5 font-semibold text-[#5c4b50] transition-colors";

export function ChipGroup({
  form,
  name,
  options,
}: {
  form: FormApi;
  name: "fields";
  options: string[];
}) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [draftError, setDraftError] = useState<string | null>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const selected = form.data[name];
  const custom = form.data.customFields;
  const all = [...options, ...custom];
  const error = form.errorFor(name);

  function toggle(option: string) {
    form.update(
      name,
      selected.includes(option)
        ? selected.filter((item) => item !== option)
        : [...selected, option],
    );
  }

  function closeDraft() {
    setAdding(false);
    setDraft("");
    setDraftError(null);
  }

  // Bidang baru langsung terpilih. Nama yang sudah ada cukup dipilih, tidak digandakan.
  function commitDraft() {
    const value = draft.trim().replace(/\s+/g, " ");
    if (!value) return closeDraft();
    if (value.length < FIELD_NAME_LENGTH.min) {
      setDraftError(`Nama bidang minimal ${FIELD_NAME_LENGTH.min} karakter.`);
      return;
    }
    const existing = all.find(
      (option) => option.toLowerCase() === value.toLowerCase(),
    );
    if (!existing) form.update("customFields", [...custom, value]);
    const option = existing ?? value;
    if (!selected.includes(option)) form.update(name, [...selected, option]);
    closeDraft();
    requestAnimationFrame(() => addButtonRef.current?.focus());
  }

  function handleDraftKey(event: KeyboardEvent<HTMLInputElement>) {
    // Enter di dalam form akan mengirim langkah ini; di sini artinya "tambahkan".
    if (event.key === "Enter") {
      event.preventDefault();
      commitDraft();
    } else if (event.key === "Escape") {
      event.preventDefault();
      closeDraft();
      requestAnimationFrame(() => addButtonRef.current?.focus());
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        role="group"
        aria-labelledby={`${name}-group-title`}
        aria-describedby={error ? `${name}-message` : undefined}
        className="flex flex-wrap gap-2"
      >
        {all.map((option, index) => {
          const checked = selected.includes(option);
          return (
            <label key={option} className="relative cursor-pointer">
              <input
                id={index === 0 ? name : undefined}
                type="checkbox"
                name={name}
                value={option}
                checked={checked}
                onChange={() => toggle(option)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  chipClass,
                  "peer-checked:border-[#9b1b3d] peer-checked:bg-[#9b1b3d] peer-checked:text-white peer-focus-visible:ring-3 peer-focus-visible:ring-[#cf2a56]/40 hover:border-[#9b1b3d]",
                )}
              >
                {checked && <Icon name="check-chip" />}
                {option}
              </span>
            </label>
          );
        })}

        {adding ? (
          <input
            autoFocus
            type="text"
            value={draft}
            maxLength={FIELD_NAME_LENGTH.max}
            placeholder="Nama bidang"
            aria-label="Nama bidang baru"
            aria-invalid={Boolean(draftError)}
            aria-describedby={draftError ? `${name}-draft-message` : undefined}
            onChange={(event) => {
              setDraft(event.target.value);
              setDraftError(null);
            }}
            onKeyDown={handleDraftKey}
            onBlur={commitDraft}
            className={cn(
              chipClass,
              "w-45 text-[#1c1316] outline-none placeholder:font-normal placeholder:text-[#7d6a70] focus-visible:border-[#cf2a56] focus-visible:ring-3 focus-visible:ring-[#cf2a56]/20 aria-invalid:border-[#9b1c1c]",
            )}
          />
        ) : (
          <button
            ref={addButtonRef}
            type="button"
            onClick={() => setAdding(true)}
            className={cn(
              chipClass,
              "cursor-pointer outline-none hover:border-[#9b1b3d] focus-visible:ring-3 focus-visible:ring-[#cf2a56]/40",
            )}
          >
            + Tambah bidang
          </button>
        )}
      </div>
      {draftError && <Message id={`${name}-draft`} error={draftError} />}
      <Message id={name} error={error} />
    </div>
  );
}

export function FileUpload({
  form,
  name,
  kind,
  title,
  hint,
}: {
  form: FormApi;
  name: "photo" | "proof" | "cv";
  kind: FileKind;
  title: string;
  hint: ReactNode;
}) {
  const [rejection, setRejection] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  // Nama file yang sedang dikonfirmasi untuk dihapus; null = dialog tertutup.
  const [removing, setRemoving] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const file = form.data[name];
  const error = rejection ?? form.errorFor(name);

  function remove() {
    setRemoving(null);
    setRejection(null);
    form.update(name, null);
    if (inputRef.current) inputRef.current.value = "";
    // Tombol hapus ikut hilang. Setelah dialog tertutup, fokus pindah ke input
    // supaya bisa langsung memilih file pengganti.
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  function accept(files: FileList | null) {
    const next = files?.[0];
    if (!next) return;
    const problem = checkFile(next, kind);
    setRejection(problem);
    form.update(name, problem ? null : next);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    // `fieldset disabled` tidak memblokir drop, jadi dicek sendiri.
    if (event.currentTarget.closest("fieldset:disabled")) return;
    accept(event.dataTransfer.files);
  }

  return (
    <>
      {/* Card: info file (label, kiri) dan tombol hapus (kanan) bersebelahan. */}
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "flex min-w-0 items-center justify-between gap-2 rounded-[16px] border transition-colors has-[label_:focus-visible]:ring-3 has-[label_:focus-visible]:ring-[#cf2a56]/40",
          error
            ? "border-[#f1b5b5] bg-[#fdecec]"
            : file
              ? "border-[#eadfe2] bg-white"
              : "border-dashed border-[#f5b8c6] bg-[#fdf0f3]",
          dragging && "border-[#cf2a56]",
        )}
      >
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 p-4">
          <input
            ref={inputRef}
            id={name}
            type="file"
            accept={
              kind === "photo" ? "image/jpeg,image/png" : "application/pdf,.pdf"
            }
            aria-label={title}
            aria-invalid={Boolean(error)}
            aria-describedby={`${name}-message`}
            onChange={(event) => {
              accept(event.target.files);
              // Dikosongkan supaya file yang sama bisa dipilih lagi.
              event.target.value = "";
            }}
            className="sr-only"
          />
          <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-white">
            <Icon name={error ? "upload-error" : file ? "file-text" : "upload"} />
          </span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm leading-5 font-semibold break-words">
              {file && !error ? file.name : title}
            </span>
            <span
              id={`${name}-message`}
              aria-live="polite"
              className={cn(
                "text-xs leading-4 font-medium",
                error ? "text-[#9b1c1c]" : "text-[#7d6a70]",
              )}
            >
              {error ??
                (file ? `${formatFileSize(file.size)} · Ganti file` : hint)}
            </span>
          </span>
        </label>
        {file && (
          // Di luar <label> (tombol di dalam label tidak valid dan ikut membuka pemilih file).
          // Selalu terlihat: abu-abu, merah saat di-hover atau difokus.
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setRemoving(file.name);
            }}
            aria-label={`Hapus ${file.name}`}
            aria-haspopup="dialog"
            title="Hapus file"
            className="relative z-10 mr-4 flex shrink-0 cursor-pointer items-center justify-center rounded-lg p-1.5 text-gray-400 outline-none transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:bg-red-50 focus-visible:text-red-600 focus-visible:ring-3 focus-visible:ring-red-600/30 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
          >
            <X aria-hidden="true" className="size-5" strokeWidth={2.25} />
          </button>
        )}
      </div>
      <ConfirmDialog
        open={removing !== null}
        title="Hapus file ini?"
        description={
          <>
            <span className="font-semibold text-[#1c1316]">{removing}</span>{" "}
            akan dihapus dari pengajuan. Setelah itu kamu bisa mengunggah file
            pengganti.
          </>
        }
        keepLabel="Batal"
        confirmLabel="Hapus"
        emphasis="confirm"
        onKeep={() => setRemoving(null)}
        onConfirm={remove}
      />
    </>
  );
}
