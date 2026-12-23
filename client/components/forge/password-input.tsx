"use client";

import { useState, type ComponentProps } from "react";
import {
  Check,
  Circle,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Smartphone,
  User,
} from "lucide-react";

export function AuthInput(props: ComponentProps<"input">) {
  const Icon =
    props.type === "email"
      ? Mail
      : props.autoComplete === "one-time-code"
        ? Smartphone
        : User;
  return (
    <div className="inputwrap">
      <Icon aria-hidden="true" />
      <input {...props} />
    </div>
  );
}

// These hints are advisory. The existing validators own password acceptance.
export function PasswordStrength({ value, id }: { value: string; id: string }) {
  const criteria = [
    { text: "8+ characters", met: value.length >= 8 },
    {
      text: "Upper & lower case",
      met: /[A-Z]/.test(value) && /[a-z]/.test(value),
    },
    { text: "Number", met: /[0-9]/.test(value) },
    { text: "Symbol", met: /[^A-Za-z0-9\s]/.test(value) },
  ];
  const level =
    value.length < 8
      ? Number(value.length > 0)
      : criteria.filter((c) => c.met).length;
  return (
    <div id={id} className="meter">
      <span className="sr-only">
        Use 8 to 128 characters. The other suggestions are optional.
      </span>
      <div
        className={"strength" + (level === 4 ? " complete" : "")}
        aria-live="polite"
      >
        <div aria-hidden="true">
          {criteria.map((c, i) => (
            <i key={c.text} className={i < level ? "pass" : ""} />
          ))}
        </div>
        {["Strength", "Weak", "Fair", "Good", "Strong"][level]}
      </div>
      <div className="rules">
        {criteria.map((c) => (
          <span key={c.text} className={c.met ? "pass" : ""}>
            {c.met ? <Check className="ico" /> : <Circle className="ico" />}
            <span className="sr-only">{c.met ? "Included" : "Suggestion"}</span>
            {c.text}
          </span>
        ))}
      </div>
    </div>
  );
}

export function PasswordInput({
  visibilityLabel = "password",
  ...props
}: Omit<ComponentProps<"input">, "type"> & { visibilityLabel?: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="inputwrap">
      <LockKeyhole aria-hidden="true" />
      <input {...props} type={visible ? "text" : "password"} />
      <button
        type="button"
        aria-label={`${visible ? "Hide" : "Show"} ${visibilityLabel}`}
        aria-pressed={visible}
        disabled={props.disabled}
        onClick={() => setVisible((value) => !value)}
      >
        {visible ? (
          <EyeOff size={18} aria-hidden="true" />
        ) : (
          <Eye size={18} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
