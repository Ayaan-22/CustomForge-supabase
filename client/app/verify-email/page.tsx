"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Mail } from "lucide-react";
import { rememberVerificationReturn, verificationTarget } from "@/lib/safe-redirect";
import { useAuth } from "@/lib/auth-context";
import { AuthService } from "@/services/auth-service";
import { requireSuccess } from "@/lib/query-result";
import {
  requestEmailVerification,
  verificationRequestMessage,
} from "@/lib/email-verification";
import { Button } from "@/components/ui/button";
import {
  useRegistrationEmail,
  useResendTimer,
} from "@/hooks/use-email-request";
import { Label } from "@/components/ui/label";
import {
  AuthShell,
  AuthFeedback,
  AuthLoading,
} from "@/components/forge/auth-shell";
import { AuthInput, PasswordInput } from "@/components/forge/password-input";

type Feedback = {
  owner: string;
  tone: "error" | "success";
  message: string;
} | null;

export default function VerifyEmailPage() {
  const router = useRouter();
  const { user, isEmailVerified, isLoading } = useAuth();
  const [target, setTarget] = useState("");
  const owner = user?.id || "guest";
  const registered = useRegistrationEmail();
  const resend = useResendTimer();
  const [editing, setEditing] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [pending, setPending] = useState(false);
  const inbox = Boolean(
    user || (!editing && (registered || feedback?.tone === "success")),
  );
  const recipient = user?.email || email || registered;
  function editRecipient(passwordOnly: boolean) {
    setEmail(recipient);
    setFeedback(null);
    setEditing(true);
    requestAnimationFrame(() =>
      document
        .getElementById(
          passwordOnly ? "verification-password" : "verification-email",
        )
        ?.focus(),
    );
  }
  const sending = useRef(false);
  const currentOwner = useRef(owner);
  const feedbackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      currentOwner.current !== owner &&
      currentOwner.current !== "unmounted"
    ) {
      setEmail("");
      setEditing(true);
    }
    currentOwner.current = owner;
    setPassword("");
    setFeedback(null);
  }, [owner]);
  useEffect(() => {
    const next = verificationTarget("/verify-email", window.location.search);
    setTarget(next);
    if (isEmailVerified) router.replace(next || "/profile");
    else if (!isLoading) rememberVerificationReturn(next, user?.id);
  }, [isEmailVerified, isLoading, router, user?.id]);
  const login = target ? "/login?redirect=" + encodeURIComponent(target) : "/login";
  useEffect(() => {
    if (feedback?.owner === owner) feedbackRef.current?.focus();
  }, [feedback, owner]);
  useEffect(
    () => () => {
      currentOwner.current = "unmounted";
    },
    [],
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if ((inbox && !user) || sending.current || resend.remaining) return;
    sending.current = true;
    setPending(true);
    setFeedback(null);
    const requestOwner = owner;
    try {
      const response = requireSuccess(
        await requestEmailVerification(
          { signedIn: Boolean(user), email, password },
          AuthService,
        ),
      );
      if (currentOwner.current !== requestOwner) return;
      setPassword("");
      setEditing(false);
      resend.start();
      setFeedback({
        owner: requestOwner,
        tone: "success",
        message: verificationRequestMessage(response.data?.message),
      });
    } catch (error) {
      if (currentOwner.current !== requestOwner) return;
      setFeedback({
        owner: requestOwner,
        tone: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to request a verification link. Please try again.",
      });
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  return (
    <AuthShell
      eyebrow="Email verification"
      title={inbox ? "Check your inbox" : "Get a new link"}
      compact
      mail={inbox ? "mail" : undefined}
      description={
        inbox
          ? "Open the link in your CustomForge email to verify your address."
          : "Enter your account email and password to request a fresh verification link."
      }
      variant="verify"
    >
      {isLoading || isEmailVerified ? (
        <AuthLoading
          message={
            isEmailVerified ? "Opening your account…" : "Checking your account…"
          }
        />
      ) : (
        <form onSubmit={submit} className="forge-auth-form" aria-busy={pending}>
          {inbox ? (
            <div className="mailbox row">
              <Mail className="ico" aria-hidden="true" />
              <span className="sr-only">Account email</span>
              <strong>{recipient}</strong>
              {!user && (
                <button
                  type="button"
                  className="link"
                  onClick={() => editRecipient(false)}
                >
                  Change
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="forge-auth-field">
                <Label htmlFor="verification-email">Email address</Label>
                <AuthInput
                  id="verification-email"
                  type="email"
                  autoComplete="email"
                  maxLength={255}
                  required
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setFeedback(null);
                  }}
                  disabled={pending}
                  placeholder="you@example.com"
                />
              </div>
              <div className="forge-auth-field">
                <Label htmlFor="verification-password">Password</Label>
                <PasswordInput
                  id="verification-password"
                  autoComplete="current-password"
                  minLength={8}
                  maxLength={128}
                  required
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setFeedback(null);
                  }}
                  disabled={pending}
                  placeholder="Enter your password"
                />
              </div>
            </>
          )}
          {feedback?.owner === owner && (
            <div
              ref={feedbackRef}
              tabIndex={-1}
              className="forge-auth-result-focus"
            >
              <AuthFeedback
                tone={feedback.tone}
                title={
                  feedback.tone === "error"
                    ? "Request needs another try"
                    : "Request accepted"
                }
              >
                {feedback.message}
              </AuthFeedback>
            </div>
          )}
          {pending && (
            <AuthLoading message="Requesting a fresh verification link…" />
          )}
          {inbox && !user ? (
            <Button className="forge-auth-submit" asChild>
              <Link href={login}>
                Back to log in <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          ) : (
            <Button
              className="forge-auth-submit"
              type="submit"
              disabled={pending || !!resend.remaining}
            >
              {resend.remaining
                ? "Resend in " + resend.remaining + "s"
                : pending
                  ? "Requesting link…"
                  : "Resend verification link"}
              {!pending && <ArrowRight aria-hidden="true" />}
            </Button>
          )}
          <p className="forge-auth-field-help">
            Check your spam folder and open the newest link. A new request
            replaces older verification links.
          </p>
          <div
            className={
              inbox && !user
                ? "forge-auth-links forge-auth-switch"
                : "forge-auth-links"
            }
          >
            {inbox && !user ? (
              <>
                Didn’t get it?
                <button
                  type="button"
                  disabled={!!resend.remaining}
                  onClick={() => editRecipient(true)}
                >
                  {resend.remaining
                    ? "Resend in " + resend.remaining + "s"
                    : "Resend email"}
                </button>
              </>
            ) : (
              <Link href={login}>Back to sign in</Link>
            )}
            {!inbox && <Link href="/forgot-password">Forgot password?</Link>}
          </div>
        </form>
      )}
    </AuthShell>
  );
}
