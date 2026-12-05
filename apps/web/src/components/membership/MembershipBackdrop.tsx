/* eslint-disable @next/next/no-img-element */

// Posisi mengikuti Figma "Latar footer" (node 1153:36330). Semua lapisan dicerminkan vertikal.
const BLOOMS = [
  { name: "cream", box: "top-[420px] left-[46.11%] right-[11.13%] h-[300px]", image: "-53.33% -27.35%" },
  { name: "peach", box: "top-[380px] left-[-2.05%] right-[55.99%] h-[400px]", image: "-40% -25.4%" },
  { name: "brand", box: "top-[340px] left-[68.35%] right-[-19.33%] h-[420px]", image: "-38.1% -22.94%" },
];

/** Latar halaman membership: gradasi bingkai Figma plus hiasan bawah yang tembus ke footer. */
export function MembershipBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#f7d0da_0%,#fbdde4_22%,#fdf0f3_50%,#fbf7f7_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-[560px]">
        {BLOOMS.map((bloom) => (
          <div key={bloom.name} className={`absolute -scale-y-100 ${bloom.box}`}>
            <div className="absolute" style={{ inset: bloom.image }}>
              <img alt="" src={`/img/membership/footer/bloom-${bloom.name}.svg`} className="block size-full max-w-none" />
            </div>
          </div>
        ))}
        {/* Dipudarkan ke atas supaya tepi grid dan ornamen tidak terlihat memotong. */}
        <div className="absolute inset-0 overflow-hidden mask-t-from-50%">
          <img
            alt=""
            src="/img/lomba/header/grid.png"
            className="absolute inset-x-0 top-[-160px] h-[720px] w-full max-w-none -scale-y-100 object-cover opacity-35"
          />
          <div className="absolute top-[-24px] right-[-11.11%] left-0 h-[608px] -scale-y-100">
            <img
              alt=""
              src="/img/membership/footer/ornament.svg"
              className="block h-[1216px] w-full max-w-none object-cover object-left-top"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
