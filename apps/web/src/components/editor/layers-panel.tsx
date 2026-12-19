"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type Modifier,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Copy, GripVertical, PanelBottom, PanelTop, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { blockKeys } from "~/lib/preview-protocol";
import type { LayoutSlot, ProjectLayout } from "~/lib/project";
import { Tip } from "~/components/tip";

/**
 * Keeps a dragged row inside the list: vertical only, and clamped to the list's box
 * (`containerNodeRect` is the row's parent, the <ol>), so it can't be dropped over the
 * navbar, the footer or the rest of the panel. Inline rather than @dnd-kit/modifiers,
 * which would be a package for these few lines.
 */
const restrictToList: Modifier = ({ transform, draggingNodeRect, containerNodeRect }) => {
  if (!draggingNodeRect || !containerNodeRect) return { ...transform, x: 0 };
  const minY = containerNodeRect.top - draggingNodeRect.top;
  const maxY = containerNodeRect.bottom - draggingNodeRect.bottom;
  return { ...transform, x: 0, y: Math.min(Math.max(transform.y, minY), maxY) };
};

/**
 * The page's blocks as a layers list, between the layout's navbar and footer,
 * which stay pinned at the top and bottom because every page shares them.
 * Drag a row by its handle (or focus the handle and use Space and the arrow
 * keys) to reorder; select a row to scroll the canvas to its block.
 */
export function LayersPanel({
  blocks,
  layout,
  titles,
  selected,
  onSelect,
  onChange,
  onRemoveSlot,
}: {
  blocks: string[];
  layout: ProjectLayout;
  titles: Record<string, string>;
  /** A page block by its index, or the layout's navbar or footer. */
  selected: number | LayoutSlot | undefined;
  onSelect: (selection: number | LayoutSlot) => void;
  /** New block list, and where the selection moved to. */
  onChange: (blocks: string[], selected: number | undefined) => void;
  onRemoveSlot: (slot: LayoutSlot) => void;
}) {
  const keys = blockKeys(blocks);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = keys.indexOf(String(active.id));
    const to = keys.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    if (typeof selected !== "number") {
      onChange(arrayMove(blocks, from, to), undefined);
      return;
    }
    let nextSelected: number | undefined = selected;
    if (selected === from) nextSelected = to;
    else if (selected !== undefined && from < selected && to >= selected) nextSelected = selected - 1;
    else if (selected !== undefined && from > selected && to <= selected) nextSelected = selected + 1;
    onChange(arrayMove(blocks, from, to), nextSelected);
  }

  function duplicate(index: number) {
    const next = [...blocks];
    next.splice(index + 1, 0, blocks[index]!);
    onChange(next, index + 1);
  }

  function remove(index: number) {
    const next = blocks.filter((_, i) => i !== index);
    let nextSelected = typeof selected === "number" ? selected : undefined;
    if (selected === index) nextSelected = undefined;
    else if (nextSelected !== undefined && nextSelected > index) nextSelected = nextSelected - 1;
    onChange(next, nextSelected);
  }

  const slot = (name: LayoutSlot) => (
    <LayoutLayer
      slot={name}
      title={layout[name] ? (titles[layout[name]] ?? layout[name]) : null}
      selected={selected === name}
      onSelect={() => onSelect(name)}
      onRemove={() => onRemoveSlot(name)}
    />
  );

  return (
    <div className="flex flex-col gap-1">
      {slot("navbar")}
      {blocks.length === 0 ? (
        <p className="px-1 py-3 text-xs text-fd-muted-foreground">
          No blocks yet. Pick one from the catalog to start the page.
        </p>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToList]}
          onDragEnd={onDragEnd}
        >
          <SortableContext items={keys} strategy={verticalListSortingStrategy}>
            <ol className="flex flex-col gap-1">
              {blocks.map((name, index) => (
                <Layer
                  key={keys[index]}
                  id={keys[index]!}
                  title={titles[name] ?? name}
                  selected={selected === index}
                  onSelect={() => onSelect(index)}
                  onDuplicate={() => duplicate(index)}
                  onRemove={() => remove(index)}
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      )}
      {slot("footer")}
    </div>
  );
}

const SLOT_LABELS: Record<LayoutSlot, string> = { navbar: "Navbar", footer: "Footer" };

/**
 * The layout's navbar or footer: pinned, shared by every page, so it has no
 * handle or Duplicate. Picking another one in the catalog replaces it.
 */
function LayoutLayer({
  slot,
  title,
  selected,
  onSelect,
  onRemove,
}: {
  slot: LayoutSlot;
  title: string | null;
  selected: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const Icon = slot === "navbar" ? PanelTop : PanelBottom;
  const label = SLOT_LABELS[slot];
  if (!title) {
    return (
      <p className="flex items-center gap-2 rounded-md border border-dashed px-2 py-1.5 text-xs text-fd-muted-foreground max-md:py-2.5">
        <Icon className="size-3.5 shrink-0" aria-hidden />
        No {slot}. Pick one from the {label} blocks.
      </p>
    );
  }
  return (
    <div
      className={cn(
        "flex items-center gap-1 rounded-md border bg-fd-muted/50 pe-1 text-sm",
        selected && "border-fd-primary",
      )}
    >
      <Tip label={`${label} on every page`}>
        <span className="flex h-8 w-6 shrink-0 items-center justify-center text-fd-muted-foreground max-md:h-10 max-md:w-8">
          <Icon className="size-3.5" aria-label={`${label} on every page`} />
        </span>
      </Tip>
      <button
        type="button"
        onClick={onSelect}
        aria-current={selected}
        className="min-w-0 flex-1 truncate py-1.5 text-left max-md:py-2.5"
      >
        {title}
      </button>
      <Tip label="Remove from every page">
        <button
          type="button"
          aria-label={`Remove ${title} from every page`}
          onClick={onRemove}
          className="rounded p-1 text-fd-muted-foreground hover:bg-fd-accent hover:text-red-600 max-md:p-2"
        >
          <Trash2 className="size-3.5" />
        </button>
      </Tip>
    </div>
  );
}

function Layer({
  id,
  title,
  selected,
  onSelect,
  onDuplicate,
  onRemove,
}: {
  id: string;
  title: string;
  selected: boolean;
  onSelect: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id,
  });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "group flex items-center gap-1 rounded-md border bg-fd-background pe-1 text-sm",
        selected && "border-fd-primary",
        isDragging && "relative z-10 shadow-md",
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        aria-label={`Move ${title}`}
        className="flex h-8 w-6 shrink-0 cursor-grab touch-none items-center justify-center text-fd-muted-foreground active:cursor-grabbing max-md:h-10 max-md:w-8"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-3.5" />
      </button>
      <button
        type="button"
        onClick={onSelect}
        aria-current={selected}
        className="min-w-0 flex-1 truncate py-1.5 text-left max-md:py-2.5"
      >
        {title}
      </button>
      <Tip label="Duplicate">
        <button
          type="button"
          aria-label={`Duplicate ${title}`}
          onClick={onDuplicate}
          className="rounded p-1 text-fd-muted-foreground hover:bg-fd-accent hover:text-fd-accent-foreground max-md:p-2"
        >
          <Copy className="size-3.5" />
        </button>
      </Tip>
      <Tip label="Remove">
        <button
          type="button"
          aria-label={`Remove ${title}`}
          onClick={onRemove}
          className="rounded p-1 text-fd-muted-foreground hover:bg-fd-accent hover:text-red-600 max-md:p-2"
        >
          <Trash2 className="size-3.5" />
        </button>
      </Tip>
    </li>
  );
}
