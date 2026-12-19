"use client";

import { Popover } from "@base-ui/react/popover";
import { isHexColor, normalizeHex } from "@tenso-ui/core";
import { type KeyboardEvent, type PointerEvent, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { rememberColor, useRecentColors } from "~/lib/recent-colors";
import { fieldClasses, popoverPopupClasses } from "./controls";

interface Hsv {
  h: number;
  s: number;
  v: number;
}

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

function hsvToHex({ h, s, v }: Hsv): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return `#${[f(5), f(3), f(1)]
    .map((channel) =>
      Math.round(channel * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

function hexToHsv(hex: string): Hsv {
  const n = parseInt(normalizeHex(hex).slice(1), 16);
  const [r, g, b] = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  const max = Math.max(r, g, b);
  const diff = max - Math.min(r, g, b);
  let h = 0;
  if (diff !== 0) {
    if (max === r) h = ((g - b) / diff) % 6;
    else if (max === g) h = (b - r) / diff + 2;
    else h = (r - g) / diff + 4;
  }
  h *= 60;
  return { h: h < 0 ? h + 360 : h, s: max === 0 ? 0 : diff / max, v: max };
}

/** Arrow keys move 1% (1° of hue), 10 with Shift. Null for keys the control ignores. */
function arrowStep(event: KeyboardEvent): { x: number; y: number } | null {
  const step = event.shiftKey ? 10 : 1;
  if (event.key === "ArrowLeft") return { x: -step, y: 0 };
  if (event.key === "ArrowRight") return { x: step, y: 0 };
  if (event.key === "ArrowUp") return { x: 0, y: step };
  if (event.key === "ArrowDown") return { x: 0, y: -step };
  return null;
}

/**
 * A hex color for the theme editors: a swatch that opens a saturation and
 * brightness area with a hue bar and a row of recently used colors, and a
 * hex field. Both bars are sliders with arrow keys. Empty means no color.
 * Only for the site, not a registry primitive.
 */
export function ColorPicker({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  value: string | undefined;
  placeholder: string;
  onChange: (hex: string | undefined) => void;
}) {
  const id = useId();
  const hex = value && isHexColor(value) ? normalizeHex(value) : undefined;
  const recent = useRecentColors();

  // The position comes from the value. The last one emitted is kept so the
  // thumbs don't jump when a hex can't hold it (the hue of a gray, the
  // saturation of black) and don't jitter from rounding to hex.
  const [anchor, setAnchor] = useState<{ hex: string; hsv: Hsv } | null>(null);
  const hsv = ((): Hsv => {
    if (!hex) return anchor?.hsv ?? { h: 250, s: 0.6, v: 0.8 };
    if (anchor?.hex === hex) return anchor.hsv;
    const derived = hexToHsv(hex);
    const hueless = derived.s <= 0.01 || derived.v <= 0.01;
    return anchor && hueless ? { ...derived, h: anchor.hsv.h } : derived;
  })();
  const [draft, setDraft] = useState<string | null>(null);

  const frame = useRef<number | null>(null);
  const pending = useRef<Hsv | null>(null);
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    [],
  );

  const commit = (next: Hsv) => {
    const nextHex = hsvToHex(next);
    setAnchor({ hex: nextHex, hsv: next });
    onChange(nextHex);
  };

  // Each change builds a theme and repaints the preview, so a drag emits once per frame.
  const schedule = (next: Hsv) => {
    pending.current = next;
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      if (pending.current) commit(pending.current);
      pending.current = null;
    });
  };

  const drag = (event: PointerEvent<HTMLDivElement>, move: (rect: DOMRect) => Hsv) => {
    if (event.type === "pointerdown") event.currentTarget.setPointerCapture(event.pointerId);
    else if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    schedule(move(event.currentTarget.getBoundingClientRect()));
  };

  const onAreaPointer = (event: PointerEvent<HTMLDivElement>) =>
    drag(event, (rect) => ({
      h: hsv.h,
      s: clamp((event.clientX - rect.left) / rect.width),
      v: clamp(1 - (event.clientY - rect.top) / rect.height),
    }));

  const onHuePointer = (event: PointerEvent<HTMLDivElement>) =>
    drag(event, (rect) => ({ ...hsv, h: clamp((event.clientX - rect.left) / rect.width) * 360 }));

  const onAreaKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = arrowStep(event);
    if (!step) return;
    event.preventDefault();
    commit({ h: hsv.h, s: clamp(hsv.s + step.x / 100), v: clamp(hsv.v + step.y / 100) });
  };

  const onHueKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = arrowStep(event);
    const h = step ? hsv.h + step.x + step.y : event.key === "Home" ? 0 : event.key === "End" ? 360 : null;
    if (h === null) return;
    event.preventDefault();
    commit({ ...hsv, h: clamp(h, 0, 360) });
  };

  const typeHex = (raw: string) => {
    const next = raw.trim();
    setDraft(next);
    if (next === "") {
      setAnchor(null);
      onChange(undefined);
    } else if (isHexColor(next)) {
      setAnchor(null);
      onChange(normalizeHex(next));
    }
  };

  const text = draft ?? hex ?? "";
  const invalid = draft !== null && draft !== "" && !isHexColor(draft);
  const saturation = Math.round(hsv.s * 100);
  const brightness = Math.round(hsv.v * 100);
  const sliderClasses = "relative touch-none outline-none select-none focus-visible:ring-2 focus-visible:ring-fd-ring";

  return (
    <div className="flex items-center gap-1.5">
      {/* A color counts as used once the picker closes on it, not at every step of a drag. */}
      <Popover.Root onOpenChange={(open) => !open && hex && rememberColor(hex)}>
        <Popover.Trigger
          aria-label={`${label} picker`}
          className={cn(
            "size-7 shrink-0 cursor-default appearance-none overflow-hidden rounded-full border p-0 ring-offset-2 ring-offset-fd-background outline-none focus-visible:ring-2 focus-visible:ring-fd-ring",
            hex && "ring-2 ring-fd-primary",
          )}
        >
          {/* The fill is a round span clipped by the round trigger, so no browser paints it as a square. */}
          <span
            aria-hidden
            className="block size-full rounded-full"
            style={{
              background: hex ?? "conic-gradient(from 90deg, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)",
            }}
          />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner side="bottom" align="start" sideOffset={6} className="z-50">
            <Popover.Popup className={cn(popoverPopupClasses, "flex flex-col gap-3 p-3")}>
              <div
                role="slider"
                tabIndex={0}
                aria-label="Saturation and brightness"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={saturation}
                aria-valuetext={`Saturation ${saturation}%, brightness ${brightness}%`}
                className={cn(sliderClasses, "h-36 w-full cursor-crosshair rounded-md")}
                style={{
                  background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${hsv.h} 100% 50%))`,
                }}
                onPointerDown={onAreaPointer}
                onPointerMove={onAreaPointer}
                onKeyDown={onAreaKey}
              >
                <span
                  className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md"
                  style={{
                    left: `${hsv.s * 100}%`,
                    top: `${(1 - hsv.v) * 100}%`,
                    background: hex ?? hsvToHex(hsv),
                  }}
                />
              </div>
              <div
                role="slider"
                tabIndex={0}
                aria-label="Hue"
                aria-valuemin={0}
                aria-valuemax={360}
                aria-valuenow={Math.round(hsv.h)}
                className={cn(sliderClasses, "h-3 w-full cursor-default rounded-full")}
                style={{ background: "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)" }}
                onPointerDown={onHuePointer}
                onPointerMove={onHuePointer}
                onKeyDown={onHueKey}
              >
                <span
                  className="pointer-events-none absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md"
                  style={{ left: `${(hsv.h / 360) * 100}%`, background: `hsl(${hsv.h} 100% 50%)` }}
                />
              </div>
              {recent.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs text-fd-muted-foreground">Recent</span>
                  {/* Eight to a row, sized to fit the popup. */}
                  <div className="grid grid-cols-8 gap-1">
                    {recent.map((color) => (
                      <button
                        key={color}
                        type="button"
                        aria-label={color.toUpperCase()}
                        aria-pressed={color === hex}
                        onClick={() => {
                          setAnchor(null);
                          onChange(color);
                        }}
                        className={cn(
                          "aspect-square cursor-default rounded-full border ring-offset-2 ring-offset-fd-background transition-shadow outline-none focus-visible:ring-2 focus-visible:ring-fd-ring",
                          color === hex && "ring-2 ring-fd-primary",
                        )}
                        style={{ background: color }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      <input
        id={id}
        aria-label={label}
        aria-invalid={invalid || undefined}
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        value={text}
        onChange={(event) => typeHex(event.currentTarget.value)}
        onBlur={() => {
          setDraft(null);
          if (hex) rememberColor(hex);
        }}
        className={cn(fieldClasses, "h-7 min-w-0 font-mono aria-invalid:border-red-500 sm:text-xs")}
      />
    </div>
  );
}
