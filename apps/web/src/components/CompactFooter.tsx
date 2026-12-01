/* eslint-disable @next/next/no-img-element */

// Footer ringkas (Figma: Footer "Compact"), dipakai di Login dan Jadi Mentor.
export default function CompactFooter() {
  return (
    <footer className="mx-auto flex w-full max-w-[1264px] flex-col gap-3 p-5 md:flex-row md:items-center md:justify-between md:px-8">
      <img
        src="/img/logo-upnvj-wordmark.png"
        alt="Kampus Bela Negara UPNVJ"
        width={128}
        height={32}
        className="h-8 w-32 object-contain"
      />
      <div className="flex gap-4 text-xs leading-4 font-medium">
        <p className="text-[#7d6a70]">© 2026 Veteran Achieve</p>
        <a href="/privacy" className="text-[#5c4b50] hover:text-[#7a1530]">
          Kebijakan Privasi
        </a>
      </div>
    </footer>
  );
}
