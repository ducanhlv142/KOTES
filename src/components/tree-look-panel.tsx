"use client";

import { useId, useState, useTransition } from "react";
import { Check } from "lucide-react";
import { saveTreeTitleAction } from "@/app/(app)/people/actions";
import { SidePanel } from "@/components/side-panel";
import { TreePoster, type PosterText } from "@/components/tree-poster";
import { useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";
import { growUp, growsUp, posterBox, TREE_LOOKS, type TreeLook } from "@/modules/people/looks";
import { CARD, layoutTree, type TreePerson } from "@/modules/people/tree-layout";

const someone = (id: string, o: Partial<TreePerson> = {}): TreePerson => ({
  id,
  fullName: id,
  gender: null,
  birthYear: null,
  fatherId: null,
  motherId: null,
  spouseId: null,
  ...o,
});
/** Nhà mẫu ba đời cho hình xem trước. */
const SAMPLE = layoutTree([
  someone("a", { gender: "male", spouseId: "b" }),
  someone("b", { gender: "female" }),
  someone("c", { fatherId: "a", motherId: "b", birthYear: 1 }),
  someone("d", { fatherId: "a", motherId: "b", birthYear: 2, gender: "male", spouseId: "e" }),
  someone("e", { gender: "female" }),
  someone("f", { fatherId: "d", motherId: "e", birthYear: 3 }),
  someone("g", { fatherId: "d", motherId: "e", birthYear: 4 }),
]);

function Preview({ look, text }: { look: TreeLook; text: PosterText }) {
  const id = useId();
  const layout = growsUp(look) ? growUp(SAMPLE, CARD.h) : SAMPLE;
  const box = posterBox(layout, look);
  const knot = layout.couples[0].knot;
  const root = { x: knot.x, y: layout.cards.get("a")!.y + CARD.h };
  // Mọi hình cùng một cỡ: cắt vuông vức theo phần giữa tranh.
  return (
    <svg
      viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
      preserveAspectRatio={growsUp(look) ? "xMidYMax slice" : "xMidYMin slice"}
      data-look={look}
      className="tree-skin aspect-[4/3] w-full bg-(--wall)"
      aria-hidden
    >
      <TreePoster look={look} box={box} text={text} root={root} id={id} />
      <g fill="none" stroke="var(--tline)" strokeWidth={5}>
        {layout.links.map((l) => (
          <path key={l.child} d={`M${l.from.x} ${l.from.y}V${l.busY}H${l.to.x}V${l.to.y}`} />
        ))}
        {layout.couples.map((c) => (
          <path key={c.a} d={`M${c.from.x} ${c.from.y}H${c.to.x}`} />
        ))}
      </g>
      {[...layout.cards].map(([k, c]) => (
        <rect
          key={k}
          x={c.x}
          y={c.y}
          width={CARD.w}
          height={CARD.h}
          rx={look === "moon" ? 60 : look === "paper" ? 5 : 22}
          fill="var(--card-flat)"
          stroke="var(--card-edge)"
          strokeWidth={5}
        />
      ))}
    </svg>
  );
}

export function TreeLookPanel({
  look,
  text,
  customTitle,
  familyId,
  canRename,
  onPick,
  onClose,
}: {
  look: TreeLook;
  text: PosterText;
  /** Tên người dùng tự đặt; null thì đang lấy theo họ. */
  customTitle: string | null;
  familyId: string | null;
  canRename: boolean;
  onPick: (look: TreeLook) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [title, setTitle] = useState(customTitle ?? "");
  const [status, setStatus] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <SidePanel label={t.tree.look} onClose={onClose} returnTo="[data-look-button]">
      <h2 className="pr-10 text-lg font-bold">{t.tree.look}</h2>
      <div className="mt-4 grid grid-cols-2 gap-3" role="group" aria-label={t.tree.look}>
        {TREE_LOOKS.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={look === k}
            onClick={() => onPick(k)}
            className={cn(
              "flex flex-col overflow-hidden rounded-xl border-2 text-left",
              look === k ? "border-kim" : "border-line hover:border-muted",
            )}
          >
            <Preview look={k} text={text} />
            <span className="flex w-full items-center gap-1.5 px-2.5 py-2 text-sm font-medium">
              <span className="min-w-0 flex-1">{t.tree.looks[k]}</span>
              {look === k ? <Check className="size-4 shrink-0 text-kim" aria-hidden /> : null}
            </span>
          </button>
        ))}
      </div>
      {canRename ? (
        <form
          className="mt-5"
          onSubmit={(e) => {
            e.preventDefault();
            setStatus(null);
            start(async () => {
              const r = await saveTreeTitleAction(familyId, title).catch(() => ({
                error: t.common.unreachable,
              }));
              setStatus(r.error ?? t.tree.titleSaved);
            });
          }}
        >
          <label htmlFor="treeTitle" className="block text-sm font-medium">
            {t.tree.titleLabel}
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="treeTitle"
              value={title}
              maxLength={60}
              placeholder={text.title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full min-w-0 rounded-lg border border-line bg-surface-2 px-3 py-2 text-base"
            />
            <button
              disabled={pending}
              className="shrink-0 rounded-lg bg-surface-2 px-3.5 text-sm font-semibold hover:bg-line disabled:opacity-50"
            >
              {t.tree.titleSave}
            </button>
          </div>
          <p role="status" className="mt-1.5 text-xs text-muted">
            {status ?? t.tree.titleHint}
          </p>
        </form>
      ) : null}
    </SidePanel>
  );
}
