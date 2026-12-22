import Image from "next/image";
import { CircuitBoard, Image as Photo, Maximize, Plus } from "lucide-react";
import { labels, slots } from "@/lib/build-planner";
import type { Build, BuildSlot } from "@/lib/forge-store";
import type { ReactNode } from "react";

function Fan({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={"translate(" + x + " " + y + ")"}>
      <circle r={r} fill="#171615" stroke="#f97736" strokeWidth="3" />
      <g className="rotor" fill="#f57832">
        {Array.from({ length: 8 }, (_, i) => (
          <path
            key={i}
            transform={"rotate(" + i * 45 + ")"}
            d={"M0 -3Q-5 -14 2 -" + (r - 3) + "L11 -" + (r - 7) + "Q6 -9 4 -3Z"}
          />
        ))}
      </g>
      <circle r="6" fill="#1a1715" stroke="#fdb776" />
    </g>
  );
}

function Diagram({ build, lit }: { build: Build; lit?: BuildSlot }) {
  function block(
    slot: BuildSlot,
    x: number,
    y: number,
    w: number,
    h: number,
    children: ReactNode,
  ) {
    return (
      <g
        className={slot === lit ? "lit" : ""}
        data-s={slot}
        stroke="#fbebd6"
        strokeWidth="1.4"
      >
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={3}
          fill={build[slot] ? "#272421" : "#302e29"}
          strokeDasharray={build[slot] ? undefined : "5 5"}
        />
        {build[slot] && children}
      </g>
    );
  }
  return (
    <svg viewBox="0 0 360 320" aria-hidden="true">
      {block(
        "Case",
        16,
        6,
        327,
        304,
        <>
          <path
            d="M26 12v287h250V12M34 244h235M285 14v284M331 14v284"
            fill="none"
          />
          {[63, 154, 245].map((y) => (
            <Fan key={y} x={309} y={y} r={24} />
          ))}
        </>,
      )}
      {block(
        "Motherboard",
        43,
        78,
        204,
        152,
        <path
          d="M51 93h22l38 38v24H55m120-68v65h60M57 201v16h155"
          fill="none"
          stroke="#9e8a75"
        />,
      )}
      {block(
        "Cooler",
        58,
        21,
        195,
        49,
        [90, 155, 219].map((x) => <Fan key={x} x={x} y={45} r={19} />),
      )}
      {block(
        "CPU",
        96,
        89,
        55,
        52,
        <>
          <rect x="103" y="96" width="41" height="38" fill="#77503a" />
          <path
            d="M115 106h23l-5 7h-13l-5 12h-7Z"
            fill="#ff6711"
            stroke="none"
          />
        </>,
      )}
      {block(
        "RAM",
        187,
        85,
        36,
        65,
        <path
          stroke="#fe843e"
          d="M194 90v55m11-55v55m11-55v55"
          strokeWidth={4}
        />,
      )}
      {block(
        "GPU",
        46,
        155,
        222,
        46,
        [83, 153, 223].map((x) => <Fan key={x} x={x} y={178} r={18} />),
      )}
      {block(
        "Storage",
        118,
        208,
        100,
        16,
        <path d="M127 216h46m26 0h11" stroke="#ff6711" strokeWidth="5" />,
      )}
      {block(
        "Power Supply",
        40,
        251,
        125,
        41,
        <path d="M51 263h86m-86 7h86m-86 7h86" stroke="#917d66" />,
      )}
    </svg>
  );
}
const mapXY = [
  [35, 36],
  [17, 36],
  [32, 56],
  [57, 37],
  [52, 67],
  [45, 14],
  [28, 85],
  [86, 48],
];
const photoXY = [
  [32, 39],
  null,
  [40, 56],
  [48, 39],
  [33, 67],
  null,
  null,
  [74, 68],
];

export function PCStage({
  build,
  map,
  setMap,
  lit,
  highlight,
  pick,
  expand,
  image,
}: {
  build: Build;
  map: boolean;
  setMap: (value: boolean) => void;
  lit?: BuildSlot;
  highlight: (slot?: BuildSlot) => void;
  pick: (slot: BuildSlot) => void;
  expand?: () => void;
  image: string;
}) {
  const spots = slots.map((slot, i) => {
    const point = (map ? mapXY : photoXY)[i];
    if (!point) return null;
    const verb = build[slot] ? "Change " : "Choose ";
    return (
      <button
        key={slot}
        data-s={i}
        className={
          "pin " + (!build[slot] ? "vacant " : "") + (lit === slot ? "lit" : "")
        }
        style={{ left: point[0] + "%", top: point[1] + "%" }}
        onMouseEnter={() => highlight(slot)}
        onMouseLeave={() => highlight()}
        onFocus={() => highlight(slot)}
        onBlur={() => highlight()}
        onClick={() => pick(slot)}
        aria-label={verb + labels[slot].toLowerCase()}
      >
        <i>{!build[slot] && <Plus size={17} />}</i>
        <span>{labels[slot]}</span>
      </button>
    );
  });
  return (
    <div className="stage">
      {!map && (
        <Image
          key={image}
          className="tower"
          src={image}
          fill
          sizes="(max-width:705px) 94vw, 46vw"
          alt="Illustrative gaming tower with a glass side panel"
          priority
        />
      )}
      <div className="stagebar row split">
        <div className="viewtabs">
          <button aria-pressed={!map} onClick={() => setMap(false)}>
            <Photo className="ico" /> Photo
          </button>
          <button aria-pressed={map} onClick={() => setMap(true)}>
            <CircuitBoard className="ico" /> Parts map
          </button>
        </div>
        {expand && (
          <button
            className="enlarge"
            aria-label="Enlarge build"
            onClick={expand}
          >
            <Maximize className="ico" />
          </button>
        )}
      </div>
      {map ? (
        <div className="diagram">
          <div className="mapframe">
            <Diagram build={build} lit={lit} />
            {spots}
          </div>
        </div>
      ) : (
        spots
      )}
      <div className="caption row">
        <i />
        {map ? "Component layout" : "Illustrative build"}
      </div>
    </div>
  );
}
