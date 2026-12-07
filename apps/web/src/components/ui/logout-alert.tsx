"use client";

import React, { useEffect } from "react";
import { LogOut, X } from "lucide-react";

interface LogoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isLoading?: boolean;
}

export function LogoutModal({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
}: LogoutModalProps) {
  // Tutup modal saat tombol Escape ditekan
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLoading) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 px-4 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={() => {
        if (!isLoading) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-modal-title"
    >
      <div
        className="relative w-full max-w-sm rounded-2xl border border-[#F2DCE2] bg-white p-6 shadow-[0_20px_50px_rgba(139,30,63,0.16)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Tombol Close Pojok Kanan Atas */}
        <button
          type="button"
          onClick={onClose}
          disabled={isLoading}
          aria-label="Tutup dialog"
          className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-[#8B1E3F] disabled:opacity-50"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Ikon Logout */}
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDF0F3] text-[#8B1E3F]">
          <LogOut className="h-6 w-6" strokeWidth={2} />
        </div>

        {/* Teks Konfirmasi */}
        <div className="mt-4 text-center">
          <h3
            id="logout-modal-title"
            className="text-base font-bold text-slate-900"
          >
            Apakah kamu yakin untuk keluar?
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
            Kamu perlu masuk kembali menggunakan akun Google kampus untuk
            mengakses lobby tim dan mentoring.
          </p>
        </div>

        {/* Tombol Aksi */}
        <div className="mt-6 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-full border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Batal
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className="rounded-full bg-[#8B1E3F] py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#731733] disabled:opacity-60"
          >
            {isLoading ? "Keluar..." : "Ya, keluar"}
          </button>
        </div>
      </div>
    </div>
  );
}