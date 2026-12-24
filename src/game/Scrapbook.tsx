/**
 * The scrapbook (album.ts): every painted moment with the crew, locked until earned. A locked page shows a dark
 * mosaic of its painting and how to earn it; an earned page shows the painting, and opens to read what was said over
 * it again. Nineteen pages, then the twentieth: the whole crew at the café.
 */
import { useEffect, useMemo, useState } from "react";
import { CastFace } from "./IntroScreens";
import { ALBUM_ORDER, ALL_PAGES, FINALE_PAGE, FIRST, albumCount, backfillAlbum, freshPages, personCount, readAlbum, type Page } from "./album";
import { LivePainting } from "./motion/LivePainting";
import { BACKDROPS } from "./socialPlaces";
import { forPlant, readOutings, socialAfter } from "./weekend/socials";
import { placeOf } from "./weekend/places";

const KIND: Record<Page["kind"], string> = { memory: "Memory", place: "Close", home: "Evening", finale: "The last page" };

export function Scrapbook({ flags, onClose }: { flags: Record<string, boolean>; onClose: () => void }) {
  const have = useMemo(() => {
    backfillAlbum(flags);
    return readAlbum();
  }, [flags]);
  const [open, setOpen] = useState<Page | null>(null);
  const { got, of } = albumCount(have);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      if (open) setOpen(null);
      else onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, onClose]);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#1a120c]/95 p-3 sm:p-8" role="dialog" aria-label="Scrapbook" data-testid="scrapbook">
      <div className="mx-auto max-w-5xl border-2 border-[#3b2318] bg-[#f3e6d0] p-3 text-[#3b2318] sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-3xl">Scrapbook</h2>
            <p className="text-sm text-[#6a4a32]">The moments you've had with the crew. Kept on this machine, week to week.</p>
          </div>
          <button type="button" className="paper-btn" onClick={onClose} data-testid="scrapbook-close">
            Close
          </button>
        </div>
        <div className="mt-3" aria-label={`${got} of ${of} pages`} data-testid="scrapbook-count" data-got={got} data-of={of}>
          <div className="flex gap-0.5">
            {ALL_PAGES.map((p) => (
              <span key={p.id} className={"h-2 flex-1 border border-[#3b2318] " + (have.includes(p.id) ? "bg-[#c8645a]" : "bg-[#e6d4b4]")} />
            ))}
          </div>
          <p className="mt-1 font-mono text-[11px] tracking-widest">
            {got} OF {of} PAGES{got === of ? " · ALL OF THEM. THANK YOU." : ""}
          </p>
        </div>

        {ALBUM_ORDER.map((npc) => {
          const pages = ALL_PAGES.filter((p) => p.npc === npc);
          const c = personCount(npc, have);
          return (
            <section key={npc} className="mt-5" data-testid={`scrapbook-${npc}`}>
              <div className="flex items-center gap-2">
                <CastFace id={npc} zoom={1} />
                <h3 className="font-display text-xl">{FIRST[npc]}</h3>
                <span className="font-mono text-[11px] tracking-widest text-[#6a4a32]">
                  {c.got}/{c.of}
                  {c.got === c.of ? " · COMPLETE" : ""}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {pages.map((p) => (
                  <Card key={p.id} p={p} earned={have.includes(p.id)} onOpen={() => setOpen(p)} />
                ))}
              </div>
            </section>
          );
        })}

        <Weekends />

        <section className="mt-6" data-testid="scrapbook-finale">
          <h3 className="font-display text-xl">The last page</h3>
          <div className="mt-2 grid grid-cols-1">
            <Card p={FINALE_PAGE} earned={have.includes(FINALE_PAGE.id)} onOpen={() => setOpen(FINALE_PAGE)} wide />
          </div>
        </section>
      </div>

      {open ? <PageView p={open} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

/** The weekends you said yes to (weekend/socials.ts). They aren't pages: nobody is counting. */
function Weekends() {
  const been = (["holt", "colt"] as const).flatMap((plant) => readOutings(plant).sort((a, b) => a - b).map((after) => ({ plant, after, s: socialAfter(after)! })));
  if (!been.length) return null;
  return (
    <section className="mt-6" data-testid="scrapbook-weekends">
      <h3 className="font-display text-xl">Weekends</h3>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {been.map(({ plant, after, s }) => {
          const b = placeOf(forPlant(s.scene, plant))!;
          return (
            <div key={`${plant}-${after}`} data-testid={`weekend-${plant}-${after}`}>
              <img src={b.src} alt={b.alt} className="block w-full border-2 border-[#3b2318]" style={{ imageRendering: "pixelated", aspectRatio: "16 / 9" }} draggable={false} />
              <div className="mt-1 text-sm">{s.title}</div>
              <div className="text-[13px] text-[#6a4a32]">{s.when}. {forPlant(s.where, plant)}.</div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Card({ p, earned, onOpen, wide }: { p: Page; earned: boolean; onOpen: () => void; wide?: boolean }) {
  const bd = BACKDROPS[p.id];
  const img = (
    <div className="relative w-full overflow-hidden border-2 border-[#3b2318] bg-[#1a120c]" style={{ aspectRatio: "16 / 9" }}>
      <img
        src={earned ? bd.src : `/art/scenes/locked/${p.id}.png`}
        alt={earned ? bd.alt : ""}
        className="absolute inset-0 h-full w-full object-cover"
        style={{ imageRendering: "pixelated" }}
        draggable={false}
      />
      {!earned ? (
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="border-2 border-[#3b2318] bg-[#f3e6d0] px-2 py-0.5 font-mono text-[10px] tracking-widest">LOCKED</span>
        </span>
      ) : freshPages.has(p.id) ? (
        <span className="absolute right-1 top-1 border-2 border-[#3b2318] bg-[#e0b030] px-1.5 font-mono text-[10px] tracking-widest">NEW</span>
      ) : null}
    </div>
  );
  const label = (
    <div className="mt-1 text-left">
      <div className="font-mono text-[10px] tracking-widest text-[#6a4a32]">{KIND[p.kind].toUpperCase()}</div>
      <div className="text-sm">{earned ? bd.caption : p.title}</div>
      {!earned ? <div className="text-[12px] text-[#6a4a32]">{p.how}</div> : null}
    </div>
  );
  if (!earned)
    return (
      <div className={wide ? "sm:max-w-xl" : ""} data-testid={`page-${p.id}`} data-earned="0">
        {img}
        {label}
      </div>
    );
  return (
    <button type="button" className={"block w-full text-left hover:brightness-105 " + (wide ? "sm:max-w-xl" : "")} onClick={onOpen} data-testid={`page-${p.id}`} data-earned="1">
      {img}
      {label}
    </button>
  );
}

function PageView({ p, onClose }: { p: Page; onClose: () => void }) {
  const bd = BACKDROPS[p.id];
  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-[#1a120c]/95 p-3 sm:p-8" role="dialog" aria-label={bd.caption} data-testid="scrapbook-page">
      <div className="mx-auto max-w-4xl border-2 border-[#3b2318] bg-[#f3e6d0] p-3 text-[#3b2318] sm:p-4">
        <div className="relative w-full overflow-hidden border-2 border-[#3b2318]" style={{ aspectRatio: "16 / 9" }}>
          <LivePainting src={bd.src} alt={bd.alt} className="absolute inset-0 h-full w-full" />
        </div>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-[#6a4a32]">{KIND[p.kind].toUpperCase()}</div>
            <h3 className="font-display text-2xl">{bd.caption}</h3>
          </div>
          <button type="button" className="paper-btn" onClick={onClose} data-testid="scrapbook-page-close">
            Back
          </button>
        </div>
        <ol className="mt-3 space-y-2 text-[15px] leading-snug">
          {p.lines.map((l, i) => (
            <li key={i}>
              <span className="font-display text-[#8a3a2a]">{l.speaker}</span> {l.text}
              {l.choices?.length ? (
                <div className="mt-0.5 text-[12px] text-[#6a4a32]">You could say: {l.choices.map((c) => `"${c.label}"`).join(" or ")}</div>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
