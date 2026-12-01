/* eslint-disable @next/next/no-img-element */
"use client";

import {
  useState,
  type ComponentProps,
  type DragEvent,
  type ReactNode,
} from "react";
import { Select } from "@base-ui/react/select";
import { cn } from "@/lib/utils";
import {
  checkFile,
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

const PILL =
  "h-12 gap-2 rounded-full! border-[1.5px] px-6 text-base leading-6 font-semibold transition-all focus-visible:border-[#cf2a56] focus-visible:ring-[#cf2a56]/30 disabled:cursor-not-allowed disabled:opacity-60";

export const pillClass = {
  primary: cn(
    PILL,
    "bg-[#9b1b3d] text-white hover:-translate-y-0.5 hover:bg-[#9b1b3d] hover:text-white hover:shadow-[0_10px_24px_-6px_rgba(155,27,61,0.45)] active:translate-y-0 active:bg-[#7a1530]",
  ),
  secondary: cn(
    PILL,
    "border-[#9b1b3d] bg-white text-[#9b1b3d] hover:bg-[#fdf0f3] hover:text-[#9b1b3d]",
  ),
  ghost: cn(
    PILL,
    "bg-transparent text-[#9b1b3d] hover:bg-[#fdf0f3] hover:text-[#9b1b3d]",
  ),
};

const inputClass =
  "w-full rounded-[12px] border border-[#eadfe2] bg-white pr-3 pl-4 text-base leading-6 text-[#1c1316] outline-none transition-[border-color,box-shadow] placeholder:text-[#7d6a70] focus-visible:border-[#cf2a56] focus-visible:ring-3 focus-visible:ring-[#cf2a56]/20 aria-invalid:border-[1.5px] aria-invalid:border-[#9b1c1c] aria-invalid:focus-visible:ring-[#9b1c1c]/20 disabled:cursor-not-allowed disabled:opacity-60";

export function Icon({ name }: { name: string }) {
  // Ukuran mengikuti atribut width/height bawaan SVG dari Figma.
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
  children: ReactNode;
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

export function ChipGroup({
  form,
  name,
  options,
}: {
  form: FormApi;
  name: "fields" | "days";
  options: string[];
}) {
  const selected = form.data[name];
  const error = form.errorFor(name);

  function toggle(option: string) {
    form.update(
      name,
      selected.includes(option)
        ? selected.filter((item) => item !== option)
        : [...selected, option],
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        role="group"
        aria-labelledby={`${name}-group-title`}
        aria-describedby={error ? `${name}-message` : undefined}
        className="flex flex-wrap gap-2"
      >
        {options.map((option, index) => {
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
              <span className="flex h-[38px] items-center gap-1.5 rounded-full border border-[#eadfe2] bg-white px-3.5 text-sm leading-5 font-semibold text-[#5c4b50] transition-colors peer-checked:border-[#9b1b3d] peer-checked:bg-[#9b1b3d] peer-checked:text-white peer-focus-visible:ring-3 peer-focus-visible:ring-[#cf2a56]/40 hover:border-[#9b1b3d]">
                {checked && <Icon name="check-chip" />}
                {option}
              </span>
            </label>
          );
        })}
      </div>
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
  const file = form.data[name];
  const error = rejection ?? form.errorFor(name);

  function accept(files: FileList | null) {
    const next = files?.[0];
    if (!next) return;
    const problem = checkFile(next, kind);
    setRejection(problem);
    form.update(name, problem ? null : next);
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    // `fieldset disabled` tidak memblokir drop, jadi dicek sendiri.
    if (event.currentTarget.closest("fieldset:disabled")) return;
    accept(event.dataTransfer.files);
  }

  return (
    <label
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        "flex min-w-0 cursor-pointer items-center gap-3 rounded-[16px] border p-4 transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-[#cf2a56]/40",
        error
          ? "border-[#f1b5b5] bg-[#fdecec]"
          : file
            ? "border-[#eadfe2] bg-white"
            : "border-dashed border-[#f5b8c6] bg-[#fdf0f3]",
        dragging && "border-[#cf2a56]",
      )}
    >
      <input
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
        <Icon
          name={error ? "upload-error" : file ? "file-text" : "upload"}
        />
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
  );
}
