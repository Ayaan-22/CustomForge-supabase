"use client";
import { measureActionBar } from "@/lib/mobile-bars";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowRightLeft,
  Bookmark,
  ChevronRight,
  CircuitBoard,
  Cpu,
  Fan,
  Folder,
  HardDrive,
  MemoryStick,
  Package,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  TriangleAlert,
  Wallet,
  X,
  Zap,
  Monitor,
} from "lucide-react";
import { toast } from "sonner";
import { useForgeStore, type BuildSlot } from "@/lib/forge-store";
import type { Product } from "@/lib/types";
import {
  buildCost,
  entries,
  labels,
  libraryKey,
  price,
  readLibrary,
  reviewBuild,
  saveRig,
  slots,
  towerImage,
  type Rig,
  type Starter,
} from "@/lib/build-planner";
import { checkSlots } from "@/lib/builder-guidance";
import { buildPower } from "@/lib/compatibility";
import { displayMoney } from "@/lib/product-detail";
import { useBuildBag } from "@/hooks/use-build-bag";
import { ProductImage } from "@/components/forge/product-image";
import { BuilderBudget } from "@/components/forge/builder-budget";
import { BuilderCompatibility } from "@/components/forge/builder-compatibility";
import { PCStage } from "@/components/forge/pc-stage";
import { PartPicker } from "@/components/forge/pc-picker";
import {
  BuilderFAQ,
  CopyParts,
  PartsList,
  StarterBuilds,
} from "@/components/forge/pc-builds";
import { announceCartAddition } from "@/components/forge/bag-items";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import "@/app/workshop.css";
import "@/app/forge-bag.css";
import "@/app/forge-commerce.css";
import "@/app/forge-pc-builder.css";

const icons = {
  CPU: Cpu,
  Motherboard: CircuitBoard,
  GPU: Monitor,
  RAM: MemoryStick,
  Storage: HardDrive,
  Cooler: Fan,
  "Power Supply": Power,
  Case: Package,
};
const titles = {
  pick: "Choose a part",
  expand: "Build preview",
  checks: "Compatibility",
  budget: "Parts budget",
  rename: "Rename build",
  save: "Save build",
  library: "My builds",
  clear: "Start over?",
  load: "Saved build",
  starter: "Starter build",
  copy: "Parts list",
  forget: "Delete build?",
  review: "Review build",
};
type Panel = keyof typeof titles;

export default function PCBuilderPage() {
  const parts = useForgeStore((s) => s.build);
  const name = useForgeStore((s) => s.buildName);
  const replace = useForgeStore((s) => s.replaceBuild);
  const image = useForgeStore((s) => s.buildImage);
  const rig = { name, parts, image };
  const [library, setLibrary] = useState<Rig[]>([]);
  const [storageError, setStorageError] = useState("");
  const [panel, setPanel] = useState<Panel>("pick");
  const [open, setOpen] = useState(false);
  const [slot, setSlot] = useState<BuildSlot>("CPU");
  const [lit, highlight] = useState<BuildSlot>();
  const [catalogs, setCatalogs] = useState<Partial<Record<BuildSlot, string>>>(
    {},
  );
  const [map, setMap] = useState(false);
  const [candidate, setCandidate] = useState<Rig | Starter>();
  const [backup, setBackup] = useState<Rig>();
  const [message, setMessage] = useState("");
  const [draft, setDraft] = useState("");
  const [pastSummary, setPastSummary] = useState(false);
  const summary = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const bag = useBuildBag(rig);

  useEffect(() => {
    try {
      setLibrary(readLibrary(localStorage.getItem(libraryKey)));
    } catch {
      setStorageError("Saved builds could not be read on this device.");
    }
  }, []);
  useEffect(() => {
    if (!summary.current || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(
      ([entry]) => setPastSummary(entry.boundingClientRect.bottom < 60),
      { rootMargin: "-60px 0px 0px" },
    );
    observer.observe(summary.current);
    return () => observer.disconnect();
  }, []);
  const list = entries(parts);
  const missing = slots.find((s) => !parts[s]);
  const total = buildCost(parts);
  const power = buildPower(parts);
  const checks = reviewBuild(parts);
  const conflicts = checks.filter((c) => c.state === "conflict");
  const unknown = checks.some((c) => c.state === "unknown");
  const issues = conflicts.length;

  function close() {
    if (!bag.adding) setOpen(false);
  }
  function show(next: Panel) {
    if (bag.adding) return;
    if (!open)
      opener.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
    highlight(undefined);
    if (next === "save" || next === "rename") setDraft(name);
    if (next === "review") bag.reset();
    setPanel(next);
    setOpen(true);
  }
  function pick(s: BuildSlot) {
    setSlot(s);
    show("pick");
  }
  function change(next: Rig, notice: string, undo = true) {
    setBackup(undo ? rig : undefined);
    replace(next.parts, next.name, next.image);
    setMessage(notice);
    bag.reset();
    close();
  }
  function select(product?: Product) {
    change(
      { ...rig, parts: { ...parts, [slot]: product } },
      product ? product.name + " selected." : labels[slot] + " removed.",
    );
  }
  function store(next: Rig[]) {
    try {
      localStorage.setItem(libraryKey, JSON.stringify(next));
      setStorageError("");
    } catch {
      setStorageError(
        "Browser storage unavailable. These builds will last only until you leave this page.",
      );
    }
    setLibrary(next);
  }
  function choose(r: Rig | Starter, next: Panel) {
    setCandidate(r);
    show(next);
  }
  function advance() {
    if (issues) show("checks");
    else if (missing) pick(missing);
    else show("review");
  }
  const label = issues
    ? "Review issues"
    : missing
      ? "Choose " + labels[missing].toLowerCase()
      : bag.done
        ? "View bag"
        : bag.added.length
          ? "Add remaining parts"
          : "Add build to bag";
  const action =
    bag.done && !issues ? (
      <Link href="/cart" className="orange" prefetch={false}>
        {label}
        <ShoppingBag className="ico" />
      </Link>
    ) : (
      <button className="orange" onClick={advance}>
        {label}
        {missing || issues ? (
          <ArrowRight className="ico" />
        ) : (
          <ShoppingBag className="ico" />
        )}
      </button>
    );
  const stageProps = {
    build: parts,
    lit,
    highlight,
    pick,
    map,
    setMap,
    image: towerImage(image),
  };
  const back = (
    <div className="stack">
      <button className="outline" onClick={close}>
        Back to builder
      </button>
    </div>
  );
  const compatibility = (
    <BuilderCompatibility checks={checks} onEdit={pick} disabled={bag.adding} />
  );
  const status = issues
    ? issues + " conflict" + (issues === 1 ? "" : "s")
    : !checks.length
      ? "Check compatibility"
      : unknown
        ? "Check missing specs"
        : missing
          ? "No conflicts so far"
          : "Specs match";
  return (
    <div className="forge-bag bag-page builder-ui">
      <div className="gutter">
        <nav className="crumb" aria-label="Breadcrumb">
          <Link href="/" prefetch={false}>Home</Link>
          <ChevronRight className="ico" />
          <strong>PC Builder</strong>
        </nav>
        <div className="topline">
          <div className="title">
            <h1 className="display">
              PC Builder
              <svg className="swoop" viewBox="0 0 300 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M1 17Q137 -10 283 6L277 7L300 13L284 12L291 16Q133 6 13 24L19 20L0 23L9 19ZM18 12Q151 -9 269 4Q151 -5 18 15Z"
                />
              </svg>
            </h1>
          </div>
          <div className="buildtools row">
            <button onClick={() => show("clear")}>
              <span>
                <RotateCcw className="ico" />
              </span>
              Start over
            </button>
            <button onClick={() => show("library")}>
              <span>
                <Folder className="ico" />
              </span>
              My builds{library.length > 0 && <span>({library.length})</span>}
            </button>
            <button className="black" onClick={() => show("save")}>
              <Bookmark className="ico" />
              Save build
            </button>
          </div>
        </div>
        <div className="benchgrid">
          <section
            id="build-summary"
            className="workbench night"
            aria-label="Build visualization and price"
          >
            <PCStage {...stageProps} expand={() => show("expand")} />
            <div className="statusbar">
              <button
                onClick={() => show("checks")}
                aria-label={"Compatibility review. " + status}
              >
                <span
                  className={
                    "row " +
                    (issues || unknown ? "warn" : checks.length ? "good" : "")
                  }
                >
                  {issues ? (
                    <TriangleAlert className="ico" />
                  ) : (
                    <ShieldCheck className="ico" />
                  )}
                  {status}
                </span>
                <span className="row watts">
                  <Zap className="ico" />
                  {power.draw
                    ? power.draw +
                      " W" +
                      (power.psu ? " / " + power.psu + " W" : "")
                    : power.psu
                      ? power.psu + " W PSU"
                      : "Power estimate"}
                  <ChevronRight className="ico" />
                </span>
              </button>
            </div>
            <div className="estimate" ref={summary}>
              <div>
                <button
                  onClick={() => show("budget")}
                  aria-label="Build total and budget"
                >
                  Build total <Wallet size={15} />
                </button>
                <strong key={total} className="flash" aria-live="polite">
                  {displayMoney(total)}
                </strong>
              </div>
              {action}
            </div>
          </section>
          <section className="parts" aria-label="Build components">
            <div className="row split editline">
              <button
                onClick={() => show("rename")}
                aria-label={"Rename build " + name}
              >
                <span className="display rigname">{name}</span>
                <Pencil className="ico" />
              </button>
              <div
                className="completion"
                role="progressbar"
                aria-label="Build completion"
                aria-valuenow={list.length}
                aria-valuemin={0}
                aria-valuemax={8}
              >
                {list.length} of 8 parts
                <div className="segments">
                  {slots.map((s, i) => (
                    <i className={i < list.length ? "on" : ""} key={s} />
                  ))}
                </div>
              </div>
            </div>
            <div className="slots">
              {slots.map((s) => {
                const p = parts[s],
                  Icon = icons[s],
                  bad = conflicts.some((c) => checkSlots[c.label].includes(s));
                return (
                  <button
                    key={s}
                    className={
                      "partrow " +
                      (!p ? "blank " : bad ? "invalid " : "") +
                      (lit === s ? "lit" : "")
                    }
                    onClick={() => pick(s)}
                    onMouseEnter={() => highlight(s)}
                    onMouseLeave={() => highlight(undefined)}
                    onFocus={() => highlight(s)}
                    onBlur={() => highlight(undefined)}
                  >
                    <span className="thumb" key={p?.id ?? "empty"}>
                      {p ? (
                        <ProductImage
                          src={p.images[0] || "/gaming-component.jpg"}
                          fill
                          sizes="78px"
                          alt=""
                        />
                      ) : (
                        <Icon className="ico" />
                      )}
                    </span>
                    <span>
                      <span className="label">
                        {labels[s]}
                        {bad
                          ? " · Check fit"
                          : p && bag.added.includes(p.id)
                            ? " · Added to bag"
                            : ""}
                      </span>
                      <strong>
                        {p ? p.name : "Choose " + labels[s].toLowerCase()}
                      </strong>
                    </span>
                    <b>{p && displayMoney(price(p))}</b>
                    <span className="swap">
                      {p ? (
                        <ArrowRightLeft className="ico" />
                      ) : (
                        <Plus className="ico" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
        <div className="buildmessage" aria-live="polite">
          {message && (
            <div className="notice row split">
              <span>{message}</span>
              {backup ? (
                <button
                  className="under"
                  onClick={() =>
                    change(backup, "Previous build restored.", false)
                  }
                >
                  Undo
                </button>
              ) : (
                <button aria-label="Dismiss" onClick={() => setMessage("")}>
                  <X size={18} />
                </button>
              )}
            </div>
          )}
        </div>
        <div className="planlinks row split">
          <button className="under" onClick={() => show("budget")}>
            <Wallet size={16} /> Plan your budget
          </button>
          <button className="under" onClick={() => show("expand")}>
            Review parts <ArrowRight size={16} />
          </button>
        </div>
        <StarterBuilds preview={(r) => choose(r, "starter")} />
        <BuilderFAQ />
      </div>
      {pastSummary && (
        <div ref={measureActionBar} className="bag-mobile" aria-label="Build summary shortcut">
          <div className="subtotal">
            <span>{list.length}/8 parts</span>
            <strong>{displayMoney(total)}</strong>
          </div>
          {action}
        </div>
      )}

      <Sheet
        open={open}
        onOpenChange={(value) => {
          if (!value) close();
        }}
      >
        <SheetContent
          className="forge-bag bag-sheet builder-ui"
          aria-busy={bag.adding}
          onOpenAutoFocus={(e) => {
            if (
              panel === "pick" &&
              heading.current &&
              window.matchMedia("(pointer: coarse)").matches
            ) {
              e.preventDefault();
              heading.current.focus({ preventScroll: true });
            }
          }}
          onCloseAutoFocus={(e) => {
            if (opener.current?.isConnected) {
              e.preventDefault();
              opener.current.focus({ preventScroll: true });
            }
          }}
        >
          <div className="drawtop">
            <SheetTitle className="display" ref={heading} tabIndex={-1}>
              {panel === "pick" ? labels[slot] : titles[panel]}
            </SheetTitle>
          </div>
          <SheetDescription className="sr-only">
            Configure and review your PC build.
          </SheetDescription>
          <div className="drawbody" key={panel + slot}>
            {panel === "expand" && (
              <>
                <div className="bigstage">
                  <PCStage {...stageProps} />
                </div>
                <PartsList rig={rig} edit={pick} />
                <div className="stack">
                  {action}
                  <button className="outline" onClick={() => show("checks")}>
                    Check compatibility
                  </button>
                </div>
                {back}
              </>
            )}
            {panel === "pick" && (
              <PartPicker
                slot={slot}
                category={catalogs[slot]}
                chooseCatalog={(category) =>
                  setCatalogs({ ...catalogs, [slot]: category })
                }
                build={parts}
                select={select}
                pick={pick}
                close={close}
                review={() => show("expand")}
              />
            )}
            {panel === "budget" && (
              <>
                <div className="row split subtotal">
                  Build total<strong>{displayMoney(total)}</strong>
                </div>
                <BuilderBudget total={total} />
                {back}
              </>
            )}
            {panel === "checks" && (
              <>
                <div className="row split subtotal">
                  Estimated draw
                  <strong>{power.draw ? power.draw + " W" : "Unknown"}</strong>
                </div>
                <p className="hint">
                  CPU and GPU power plus 100 W for other parts. We allow 25%
                  extra when checking the power supply.
                </p>
                {compatibility}
                {missing && (
                  <div className="stack">
                    <button className="orange" onClick={() => pick(missing)}>
                      Choose {labels[missing].toLowerCase()}
                    </button>
                  </div>
                )}
                {back}
              </>
            )}
            {panel === "clear" && (
              <>
                <p className="about">
                  Clear the current parts list? Saved builds will stay in My
                  builds.
                </p>
                <div className="stack">
                  <button
                    className="orange"
                    onClick={() => {
                      change(
                        { name: "Untitled build", parts: {} },
                        "Started a new build.",
                      );
                      setMap(true);
                      bag.reset(true);
                    }}
                  >
                    Start from scratch
                  </button>
                  <button className="outline" onClick={close}>
                    Cancel
                  </button>
                </div>
              </>
            )}
            {(panel === "save" || panel === "rename") && (
              <>
                <form
                  className="rigform"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const title = draft.trim();
                    if (!title) return;
                    const next = { ...rig, name: title };
                    if (panel === "save") {
                      try {
                        store(saveRig(library, next));
                      } catch (error) {
                        toast.error((error as Error).message);
                        return;
                      }
                      replace(parts, title, image);
                      show("library");
                    } else change(next, "Build renamed.");
                  }}
                >
                  <label>
                    Build name
                    <input
                      className="buildname"
                      maxLength={26}
                      required
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                    />
                  </label>
                  <p className="hint">
                    {panel === "rename"
                      ? "Give your parts list a name."
                      : "Saved on this device. Use another name to keep a separate copy."}
                  </p>
                  <div className="stack">
                    <button className="orange" disabled={!draft.trim()}>
                      {panel === "rename"
                        ? "Rename build"
                        : library.some(
                              (r) =>
                                r.name.toLowerCase() ===
                                draft.trim().toLowerCase(),
                            )
                          ? "Update saved build"
                          : "Save build"}
                    </button>
                  </div>
                </form>
                {back}
              </>
            )}
            {panel === "library" && (
              <>
                {storageError && (
                  <p className="notice" role="alert">
                    {storageError}
                  </p>
                )}
                {!library.length && (
                  <p className="about">No saved builds yet.</p>
                )}
                {library.map((r) => (
                  <div className="linecheck" key={r.name}>
                    <div className="row split">
                      <b>{r.name}</b>
                      <b>{displayMoney(buildCost(r.parts))}</b>
                    </div>
                    <small className="mutedtxt">
                      {entries(r.parts).length} of 8 parts
                    </small>
                    <div className="row libbuttons">
                      <button
                        className="under"
                        onClick={() => choose(r, "load")}
                      >
                        Open
                      </button>
                      <button
                        className="under"
                        onClick={() => choose(r, "copy")}
                      >
                        Copy list
                      </button>
                      <button
                        className="under bad"
                        onClick={() => choose(r, "forget")}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
                <div className="stack">
                  <button className="orange" onClick={() => show("save")}>
                    Save current build
                  </button>
                </div>
                {back}
              </>
            )}
            {candidate && panel === "forget" && (
              <>
                <p className="about">Remove {candidate.name} from My builds?</p>
                <div className="stack">
                  <button
                    className="orange"
                    onClick={() => {
                      store(library.filter((r) => r !== candidate));
                      show("library");
                    }}
                  >
                    Delete saved build
                  </button>
                  <button className="outline" onClick={() => show("library")}>
                    Cancel
                  </button>
                </div>
              </>
            )}
            {candidate && panel === "copy" && (
              <>
                <CopyParts rig={candidate} />
                <div className="stack">
                  <button className="outline" onClick={() => show("library")}>
                    My builds
                  </button>
                </div>
              </>
            )}
            {candidate && (panel === "load" || panel === "starter") && (
              <>
                <div className="buildhero">
                  <Image
                    fill
                    sizes="380px"
                    alt=""
                    src={towerImage(candidate.image)}
                  />
                </div>
                <PartsList rig={candidate} />
                <p className="hint">
                  This replaces your current build. You can undo the change.
                  Prices and stock are checked again before adding to the bag.
                </p>
                <div className="stack">
                  <button
                    className="orange"
                    onClick={() => {
                      change(candidate, "Loaded " + candidate.name + ".");
                      setMap(false);
                      window.scrollTo({ top: 0 });
                    }}
                  >
                    Use this build <ArrowRight className="ico" />
                  </button>
                  <button className="outline" onClick={close}>
                    Cancel
                  </button>
                </div>
              </>
            )}
            {panel === "review" && (
              <>
                <PartsList rig={rig} edit={bag.adding ? undefined : pick} />
                <p className="hint">
                  Shipping and tax appear at checkout. Each part goes into your
                  bag separately.
                </p>
                {compatibility}
                <label className="reviewAck">
                  <input
                    type="checkbox"
                    checked={bag.acknowledged}
                    disabled={bag.adding || !!issues}
                    onChange={(e) => bag.acknowledge(e.target.checked)}
                  />
                  I’ve reviewed manufacturer support and any unverified fit.
                  This tool checks available specifications only.
                </label>
                {bag.error && (
                  <p role="alert" className="notice">
                    {bag.error}
                  </p>
                )}
                {bag.cartError && (
                  <p className="notice">
                    {bag.cartError.message}{" "}
                    <button className="under" onClick={() => bag.retry()}>
                      Retry bag
                    </button>
                  </p>
                )}
                {bag.added.length > 0 && (
                  <p className="hint" role="status">
                    Already added to your bag:{" "}
                    {list
                      .filter((e) => bag.added.includes(e.product.id))
                      .map((e) => e.product.name)
                      .join(", ")}
                    .
                  </p>
                )}
                <div className="stack">
                  {!bag.done && (
                    <button
                      className="orange"
                      disabled={
                        !!issues ||
                        !bag.acknowledged ||
                        bag.busy ||
                        !!bag.cartError
                      }
                      onClick={async () => {
                        if (await bag.submit()) {
                          setOpen(false);
                          announceCartAddition(name);
                        }
                      }}
                    >
                      {bag.adding
                        ? "Checking and adding parts…"
                        : issues
                          ? "Resolve conflicts first"
                          : bag.added.length
                            ? "Add remaining parts"
                            : "Add all parts"}{" "}
                      <ShoppingBag size={18} />
                    </button>
                  )}
                  {!!bag.added.length && !bag.adding && (
                    <Link className="outline" href="/cart" prefetch={false}>
                      View bag
                    </Link>
                  )}
                  <button
                    className="outline"
                    disabled={bag.adding}
                    onClick={close}
                  >
                    Back to builder
                  </button>
                </div>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
