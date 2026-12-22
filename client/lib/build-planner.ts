import type { Product } from "./types";
import { BUILD_SLOTS, type Build, type BuildSlot } from "./forge-store";
import {
  checkCompatibility,
  spec,
  type CompatibilityCheck,
} from "./compatibility";
import { categoryFitsSlot, checkSlots } from "./builder-guidance";
import { formatPrice } from "./format";

export type Rig = { name: string; parts: Build; image?: string };
export const slots: BuildSlot[] = [
  "CPU",
  "Motherboard",
  "GPU",
  "RAM",
  "Storage",
  "Cooler",
  "Power Supply",
  "Case",
];
export const labels: Record<BuildSlot, string> = {
  CPU: "Processor",
  Motherboard: "Motherboard",
  GPU: "Graphics card",
  RAM: "Memory",
  Storage: "Storage",
  Cooler: "CPU cooler",
  "Power Supply": "Power supply",
  Case: "Case",
};
export const price = (p: Product) => p.finalPrice ?? p.originalPrice;
export function entries(parts: Build) {
  return slots.flatMap((slot) =>
    parts[slot] ? [{ slot, product: parts[slot] }] : [],
  );
}
export function buildCost(parts: Build) {
  return entries(parts).reduce((sum, { product }) => sum + price(product), 0);
}
export function available(slot: BuildSlot, p: Product) {
  return (
    p.availability === "In Stock" &&
    p.isActive !== false &&
    (p.stock == null || p.stock > 0) &&
    categoryFitsSlot(slot, p.category) &&
    Number.isFinite(price(p)) &&
    price(p) >= 0
  );
}
export function asList(rig: Rig) {
  return [
    rig.name,
    ...entries(rig.parts).map(
      ({ slot, product }) =>
        labels[slot] +
        " · " +
        product.name +
        " · " +
        formatPrice(price(product)),
    ),
    "Total " + formatPrice(buildCost(rig.parts)),
  ].join("\n");
}

const size = (text: string) =>
  text
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace("MICROATX", "MATX")
    .replace("MINIITX", "ITX");
const split = (text: string) =>
  text
    .split(/[,/;|]/)
    .map(size)
    .filter(Boolean);
const boardSizes = ["ATX", "MATX", "ITX", "EATX"];
// Only explicit support lists can rule out a board. Free text stays unverified.
export function reviewBuild(build: Build) {
  const checks: CompatibilityCheck[] = checkCompatibility(build);
  if (build.Motherboard && build.Case) {
    const board = size(
      spec(build.Motherboard, ["form factor", "motherboard form factor"]),
    );
    const supported = split(
      spec(build.Case, [
        "supported motherboards",
        "motherboard support",
        "supported motherboard sizes",
        "motherboard compatibility",
      ]),
    );
    const known =
      boardSizes.includes(board) &&
      supported.length &&
      supported.every((s) => boardSizes.includes(s));
    checks.push({
      label: "Motherboard / case size",
      state: !known
        ? "unknown"
        : supported.includes(board)
          ? "pass"
          : "conflict",
      detail: known
        ? board + " board / case supports " + supported.join(", ")
        : "Verify the board size and case mounting points.",
    });
  }
  if (build.Storage && build.Motherboard) {
    const drive = size(spec(build.Storage, ["interface", "storage interface"]));
    const ports = split(
      spec(build.Motherboard, [
        "storage interfaces",
        "supported storage",
        "storage interface",
      ]),
    );
    // An interface match cannot establish free lanes or physical clearance.
    const matches = !!drive && ports.includes(drive);
    checks.push({
      label: "Storage interface",
      state: matches ? "pass" : "unknown",
      detail: matches
        ? "Matching interface published. Check free slots and drive dimensions."
        : "Confirm the drive interface and available ports on your motherboard.",
    });
  }
  return checks;
}
export function partChecks(build: Build, slot: BuildSlot, product: Product) {
  return reviewBuild({ ...build, [slot]: product }).filter((check) =>
    checkSlots[check.label]?.includes(slot),
  );
}
export function verifiedParts(parts: Build, live: Product[]) {
  const fresh: Build = {};
  for (const { slot, product } of entries(parts)) {
    const item = live.find((p) => p.id === product.id);
    if (!item || !available(slot, item))
      throw new Error(
        product.name +
          " is unavailable or has changed category. Choose another " +
          labels[slot].toLowerCase() +
          ".",
      );
    fresh[slot] = item;
  }
  const checks = reviewBuild(fresh);
  const issue = checks.some((c) => c.state === "conflict")
    ? "Updated product specifications conflict. Review your build."
    : JSON.stringify(checks) !== JSON.stringify(reviewBuild(parts))
      ? "Compatibility data changed. Review the updated checks."
      : entries(parts).some(
            ({ slot, product }) => price(product) !== price(fresh[slot]!),
          )
        ? "Prices changed. Review the updated parts and total."
        : null;
  return { fresh, issue };
}

export const starterArt = [
  "/workshop/night-shift.webp",
  "/workshop/frostbite.webp",
  "/workshop/prebuilt.webp",
  "/workshop/hero.webp",
];
const recipes = [
  { name: "Night Shift", tag: "Value", level: 0 },
  { name: "Frostbite", tag: "Balanced", level: 0.5 },
  { name: "Afterburner", tag: "Premium", level: 1 },
  { name: "Studio Cut", tag: "CPU focus", level: 0.35 },
];
// The last card shows the workshop team. The interactive stage needs a tower.
export function towerImage(image?: string) {
  return image === starterArt[0] || image === starterArt[1]
    ? image
    : starterArt[2];
}
export type Starter = Rig & { tag: string; image: string };
// Price tiers describe available listings, not guaranteed frame rates.
export function starterBuilds(products: Product[]): Starter[] {
  const groups = new Map(
    slots.map((slot) => [
      slot,
      products
        .filter((p) => available(slot, p))
        .sort((a, b) => price(a) - price(b)),
    ]),
  );
  const seen = new Set<string>();
  const result: Starter[] = [];
  recipes.forEach(({ name, tag, level }, index) => {
    const parts: Build = {};
    for (const slot of slots) {
      const options = groups
        .get(slot)!
        .filter(
          (p) =>
            !partChecks(parts, slot, p).some((c) => c.state === "conflict"),
        );
      const rank =
        index === 3 && (slot === "CPU" || slot === "RAM" || slot === "Storage")
          ? 1
          : level;
      const best = options[Math.round(rank * (options.length - 1))];
      if (best) parts[slot] = best;
    }
    const key = entries(parts)
      .map((e) => e.product.id)
      .join("|");
    if (!key || seen.has(key)) return;
    seen.add(key);
    result.push({ parts, name, tag, image: starterArt[index] });
  });
  return result;
}

export const libraryKey = "customforge-builder-library-v1";
export function readLibrary(raw: string | null): Rig[] {
  const data: unknown = JSON.parse(raw || "[]");
  if (!Array.isArray(data)) return [];
  return data
    .filter((rig): rig is Rig => {
      if (
        !rig ||
        typeof rig.name !== "string" ||
        !rig.name.trim() ||
        rig.name.length > 26 ||
        !rig.parts ||
        typeof rig.parts !== "object"
      )
        return false;
      return Object.entries(rig.parts as Build).every(
        ([slot, p]) =>
          BUILD_SLOTS.includes(slot as BuildSlot) &&
          p &&
          typeof p.id === "string" &&
          typeof p.name === "string" &&
          categoryFitsSlot(slot as BuildSlot, p.category) &&
          Number.isFinite(price(p)) &&
          Array.isArray(p.images) &&
          p.images.every((i) => typeof i === "string") &&
          (!p.specifications ||
            (Array.isArray(p.specifications) &&
              p.specifications.every(
                (s) =>
                  s && typeof s.key === "string" && typeof s.value === "string",
              ))),
      );
    })
    .slice(0, 8);
}
export function saveRig(library: Rig[], rig: Rig) {
  const others = library.filter(
    (r) => r.name.toLowerCase() !== rig.name.toLowerCase(),
  );
  if (others.length >= 8)
    throw new Error(
      "My builds holds eight saved builds. Delete one or update an existing name.",
    );
  return [rig, ...others];
}
