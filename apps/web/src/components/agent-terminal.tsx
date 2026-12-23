"use client";

import { CheckIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Logo } from "~/components/logo";

/** Prompts the home page's AI agents tile cycles through, with the files the CLI adds for each. */
const examples = [
  {
    prompt: "Add a pricing page with plans and an FAQ",
    files: [
      "app/pricing/page.tsx",
      "components/blocks/pricing-1.tsx",
      "components/blocks/faq-1.tsx",
      "components/ui/accordion.tsx",
    ],
  },
  {
    prompt: "Add a contact form to the home page",
    files: [
      "components/blocks/contact-1.tsx",
      "components/ui/input.tsx",
      "components/ui/textarea.tsx",
      "components/ui/label.tsx",
    ],
  },
  {
    prompt: "Add a blog with an index and post pages",
    files: [
      "app/blog/page.tsx",
      "app/blog/[slug]/page.tsx",
      "components/blocks/blog-list-1.tsx",
      "components/blocks/blog-post-1.tsx",
    ],
  },
];

type Phase = "typing" | "to-tenso" | "thinking" | "to-files" | "files" | "hold";

const TYPE_MS = 35;
const BEAM_MS = 700;
const THINK_MS = 1000;
const FILE_MS = 250;
const HOLD_MS = 2500;

/**
 * A terminal where a prompt is typed, then a beam carries it to the tenso/ui mark, which
 * pings and spins a ring while it works, and a second beam carries it on to the files it adds.
 * The card of the current step glows. Decorative: the tile's text says what it means. The server
 * renders the first example in full, and with reduced motion it stays that way.
 */
export function AgentTerminal() {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("hold");
  const [typed, setTyped] = useState(examples[0].prompt.length);
  const [shown, setShown] = useState(examples[0].files.length);
  const example = examples[index];

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let delay: number;
    let next: () => void;
    if (phase === "typing") {
      delay = TYPE_MS;
      next = () => (typed < example.prompt.length ? setTyped(typed + 1) : setPhase("to-tenso"));
    } else if (phase === "to-tenso") {
      delay = BEAM_MS;
      next = () => setPhase("thinking");
    } else if (phase === "thinking") {
      delay = THINK_MS;
      next = () => setPhase("to-files");
    } else if (phase === "to-files") {
      delay = BEAM_MS;
      next = () => setPhase("files");
    } else if (phase === "files") {
      delay = FILE_MS;
      next = () => (shown < example.files.length ? setShown(shown + 1) : setPhase("hold"));
    } else {
      delay = HOLD_MS;
      next = () => {
        setIndex((index + 1) % examples.length);
        setTyped(0);
        setShown(0);
        setPhase("typing");
      };
    }
    const timer = window.setTimeout(next, delay);
    return () => window.clearTimeout(timer);
  }, [phase, typed, shown, index, example]);

  const thinking = phase === "thinking";
  return (
    <div aria-hidden="true" className="relative isolate my-auto flex flex-col items-center pt-2 font-mono text-xs">
      {/* Dots fade out at the edges and leave a clear column for the beams. */}
      <span className="absolute -inset-4 -z-10 bg-[radial-gradient(var(--color-fd-border)_1px,transparent_1px)] [background-size:14px_14px] [mask-composite:intersect] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%),linear-gradient(to_right,black_calc(50%-1.5rem),transparent_calc(50%-1rem),transparent_calc(50%+1rem),black_calc(50%+1.5rem))]" />
      <div className="relative w-full rounded-lg border bg-fd-background">
        <Glow active={phase === "typing"} />
        <div className="flex gap-1.5 border-b px-3 py-2">
          <span className="size-2 rounded-full bg-fd-muted-foreground/30" />
          <span className="size-2 rounded-full bg-fd-muted-foreground/30" />
          <span className="size-2 rounded-full bg-fd-muted-foreground/30" />
        </div>
        <p className="min-h-[3.25rem] px-3 py-2 leading-5">
          <span className="text-fd-muted-foreground">&gt; </span>
          {example.prompt.slice(0, typed)}
          {phase === "typing" && <span className="ml-px inline-block h-3.5 w-1.5 translate-y-0.5 bg-fd-foreground" />}
        </p>
      </div>
      <Beam active={phase === "to-tenso"} />
      <span className="relative flex size-12 items-center justify-center">
        {thinking && (
          <span className="absolute inset-0 animate-[logo-ping_0.8s_ease-out_both] rounded-full border border-sky-500" />
        )}
        <span className="absolute inset-0 rounded-full bg-fd-border" />
        <span
          className={cn(
            "absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,transparent_55%,var(--color-sky-500))] opacity-0 transition-opacity duration-300",
            thinking && "animate-spin opacity-100",
          )}
        />
        <span
          className={cn(
            "relative flex size-[calc(100%-2px)] items-center justify-center rounded-full bg-fd-background",
            thinking && "animate-[logo-pop_0.4s_ease-out]",
          )}
        >
          <Logo className="size-4" />
        </span>
      </span>
      <Beam active={phase === "to-files"} />
      <div className="relative w-full rounded-lg border bg-fd-background">
        <Glow active={phase === "files"} />
        <ul className="flex min-h-[6.5rem] flex-col gap-1.5 px-3 py-2">
          {example.files.slice(0, shown).map((file) => (
            <li key={file} className="flex animate-[file-in_0.3s_ease-out] items-center gap-2">
              <CheckIcon className="size-3.5 shrink-0 text-emerald-500" />
              <span className="truncate">{file}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** A light that runs around a card's border, with a soft glow, while its step is active. */
function Glow({ active }: { active: boolean }) {
  return (
    <span
      className={cn(
        "pointer-events-none absolute -inset-px rounded-[inherit] opacity-0 shadow-[0_0_16px_--alpha(var(--color-sky-500)/30%)] transition-opacity duration-300",
        active && "opacity-100",
      )}
    >
      <span
        className={cn(
          "absolute inset-0 rounded-[inherit] bg-[conic-gradient(from_var(--glow-angle),--alpha(var(--color-sky-500)/25%)_50%,var(--color-sky-500)_85%,--alpha(var(--color-sky-500)/25%))] p-px [mask-composite:exclude] [mask-image:linear-gradient(black,black),linear-gradient(black,black)] [mask-clip:content-box,border-box]",
          active && "animate-[glow-spin_1.4s_linear_infinite]",
        )}
      />
    </span>
  );
}

/**
 * A thin vertical line; while active, a glowing comet runs down it once per pass.
 */
function Beam({ active }: { active: boolean }) {
  return (
    <span className="relative flex h-8 w-4 justify-center overflow-hidden">
      <span className="absolute inset-y-0 w-px bg-fd-border" />
      <span
        className={cn(
          "absolute inset-x-0 top-0 flex h-8 justify-center opacity-0",
          active && "animate-[beam-fall_0.7s_ease-in_infinite] opacity-100",
        )}
      >
        <span className="h-full w-px bg-gradient-to-b from-transparent to-sky-500" />
        <span className="absolute inset-x-1 bottom-0 h-2 rounded-full bg-sky-500/60 blur-[3px]" />
      </span>
    </span>
  );
}
