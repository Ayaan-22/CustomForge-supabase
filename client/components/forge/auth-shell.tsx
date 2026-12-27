"use client";

import "@/app/workshop.css";
import "@/app/forge-bag.css";
import "@/app/forge-auth.css";
import Link from "next/link";
import Image from "next/image";
import { useState, type ReactNode } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Info,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export type AuthVariant = "login" | "register" | "recovery" | "verify";
const pages = {
  login: "Log in",
  register: "Create account",
  verify: "Verify email",
  recovery: "Password recovery",
};
const stories = [
  {
    src: "hero",
    position: "77%",
    alt: "Two friends installing components at a workbench",
    caption: (
      <>
        That first
        <br />
        <em>boot</em> feeling.
      </>
    ),
  },
  {
    src: "prebuilt",
    position: "50%",
    alt: "An orange-lit gaming PC with a glass side panel",
    caption: (
      <>
        One more
        <br />
        <em>upgrade.</em>
      </>
    ),
  },
  {
    src: "keyboard",
    position: "52%",
    alt: "Mechanical keyboard with a coiled cable on an orange desk",
    caption: (
      <>
        Back in
        <br />
        the <em>game.</em>
      </>
    ),
  },
];
function WorkshopPhotos({ variant }: { variant: AuthVariant }) {
  const [index, setIndex] = useState(
    variant === "register" ? 1 : variant === "recovery" ? 2 : 0,
  );
  const scene = stories[index];
  return (
    <aside
      className="art"
      data-photo={scene.src}
      aria-label="Workshop photography"
      aria-roledescription="carousel"
    >
      <div className="photo">
        <Image
          key={scene.src}
          src={"/workshop/" + scene.src + ".webp"}
          fill
          priority
          sizes="(max-width:705px) 94vw, 47vw"
          alt={scene.alt}
          style={{ objectPosition: scene.position + " center" }}
        />
      </div>
      <div className="wash" />
      <div className="story" key={index} aria-live="polite">
        <div className="display poster">
          {scene.caption}
          <svg
            className="rays"
            viewBox="0 0 62 64"
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M8 36Q12 17 11 9M23 42Q34 20 40 16M32 56L55 46" />
          </svg>
        </div>
      </div>
      <div className="film row split">
        <div className="row">
          <b>0{index + 1}</b>
          <div className="row tracks">
            {stories.map((item, i) => (
              <button
                key={item.src}
                type="button"
                className="slide"
                aria-label={"Photo " + (i + 1)}
                aria-pressed={index === i}
                onClick={() => setIndex(i)}
              />
            ))}
          </div>
          <b>0{stories.length}</b>
        </div>
        <div className="row">
          <button
            className="step"
            type="button"
            aria-label="Previous photo"
            onClick={() =>
              setIndex((index + stories.length - 1) % stories.length)
            }
          >
            <ChevronLeft className="ico" />
          </button>
          <button
            className="step"
            type="button"
            aria-label="Next photo"
            onClick={() => setIndex((index + 1) % stories.length)}
          >
            <ChevronRight className="ico" />
          </button>
        </div>
      </div>
    </aside>
  );
}

type MailState = "mail" | "ok" | "expired";
function Envelope({ state }: { state: MailState }) {
  return (
    <svg
      className="mailart"
      viewBox="0 0 124 88"
      aria-hidden="true"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path fill="currentColor" d="M22 38 61 9l42 29v44H22Z" />
      <g className="letter">
        <path fill="#fffdf9" d="M33 59V10h56v50Z" />
        <path
          fill="none"
          d={
            state === "ok"
              ? "M51 33l8 8 14-16"
              : state === "expired"
                ? "M55 25l15 15m0-15L55 40"
                : "M49 32h24M49 39h16"
          }
        />
      </g>
      <path fill="var(--fire)" d="M22 38l40 26 41-26v44H22Z" />
      <path fill="#ff7427" d="m22 82 36-25q4-3 8 0l37 25Z" />
      <path
        stroke="var(--fire)"
        strokeWidth="3.7"
        d="m17 23-10-9m16 2-2-10M13 32 4 30m99-8 7-10m-2 18 11-4"
      />
    </svg>
  );
}

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  variant = "login",
  mail,
  compact = false,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  variant?: AuthVariant;
  mail?: MailState;
  compact?: boolean;
}) {
  return (
    <div className="forge-bag auth-ui" data-auth-variant={variant}>
      <div className="gutter">
        <nav className="crumb row" aria-label="Breadcrumb">
          <Link href="/" prefetch={false}>Home</Link>
          <ChevronRight className="ico" />
          <strong>{pages[variant]}</strong>
        </nav>
        <div className="spread">
          <WorkshopPhotos variant={variant} />
          <section className="formside" aria-labelledby="forge-auth-title">
            <div className={"leaf " + variant}>
              <header key={title} className="heading">
                {mail ? (
                  <Envelope state={mail} />
                ) : (
                  eyebrow && <div className="kicker">{eyebrow}</div>
                )}
                <h1
                  id="forge-auth-title"
                  className={"display" + (compact ? " sm" : "")}
                >
                  {title}
                  <svg
                    className="swoop"
                    viewBox="0 0 300 24"
                    aria-hidden="true"
                  >
                    <path
                      fill="currentColor"
                      d="M1 17Q137 -10 283 6L277 7L300 13L284 12L291 16Q133 6 13 24L19 20L0 23L9 19ZM18 12Q151 -9 269 4Q151 -5 18 15Z"
                    />
                  </svg>
                </h1>
                {description && <div className="bodycopy">{description}</div>}
              </header>
              {children}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
export function AuthFeedback({
  tone,
  title,
  children,
}: {
  tone: "error" | "success" | "info";
  title?: string;
  children: ReactNode;
}) {
  const Icon =
    tone === "error" ? AlertCircle : tone === "success" ? CheckCircle2 : Info;
  return (
    <div
      className={
        "tip " + (tone === "error" ? "alert" : tone === "success" ? "ok" : "")
      }
      role={tone === "error" ? "alert" : "status"}
    >
      <Icon size={18} aria-hidden="true" />
      <div>
        {title && <strong>{title}</strong>}
        <div>{children}</div>
      </div>
    </div>
  );
}
export function AuthLoading({ message }: { message: string }) {
  return (
    <span role="status" className="auth-progress">
      <i className="spinner" aria-hidden="true" />
      {message}
    </span>
  );
}
