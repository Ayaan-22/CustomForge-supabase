"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { UserService } from "@/services/user-service";
import { useAuth } from "@/lib/auth-context";
import { requireSuccess } from "@/lib/query-result";
import { SectionTitle, AccountLink } from "@/components/forge/account-shell";
import {
  PasswordInput,
  PasswordStrength,
} from "@/components/forge/password-input";
import { useTwoFactorModal } from "@/components/two-factor-modal";

const empty = { currentPassword: "", newPassword: "", confirmPassword: "" };
const fields = ["currentPassword", "newPassword", "confirmPassword"] as const;
const labels = ["Current password", "New password", "Confirm new password"];
export default function ChangePasswordPage() {
  const { user } = useAuth();
  const { requestTwoFactor, TwoFactorModal } = useTwoFactorModal();
  const form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState(empty);
  const [mismatch, setMismatch] = useState(false);
  const update = useMutation({
    mutationFn: async (data: typeof empty) => {
      const token = user?.twoFactorEnabled
        ? await requestTwoFactor(form.current)
        : undefined;
      if (user?.twoFactorEnabled && !token)
        throw new Error(
          "Verification cancelled. Your password has not changed.",
        );
      return UserService.changePassword(
        {
          passwordCurrent: data.currentPassword,
          password: data.newPassword,
          passwordConfirm: data.confirmPassword,
        },
        token || undefined,
      ).then(requireSuccess);
    },
    onSuccess: () => setValues(empty),
    gcTime: 0,
  });
  if (update.isSuccess)
    return (
      <>
        <SectionTitle title="Password updated." />
        <p role="status" className="intro">
          Your password has been changed.
        </p>
        <AccountLink href="/profile">Back to overview</AccountLink>
      </>
    );
  return (
    <>
      <SectionTitle title="Change password" />
      <p className="intro">Use a unique password with 8 to 128 characters.</p>
      <form
        className="fields"
        aria-label="Change password"
        ref={form}
        tabIndex={-1}
        data-auth-challenge-return
        onSubmit={(e) => {
          e.preventDefault();
          if (update.isPending) return;
          if (values.newPassword !== values.confirmPassword) {
            setMismatch(true);
            form.current
              ?.querySelector<HTMLInputElement>("#confirmPassword")
              ?.focus();
            return;
          }
          update.mutate(values);
        }}
      >
        {fields.map((key, i) => (
          <div className="field" key={key}>
            <label htmlFor={key}>{labels[i]}</label>
            <PasswordInput
              id={key}
              required
              autoComplete={i ? "new-password" : "current-password"}
              minLength={i ? 8 : undefined}
              maxLength={128}
              disabled={update.isPending}
              value={values[key]}
              visibilityLabel={labels[i].toLowerCase()}
              aria-invalid={mismatch && i === 2}
              aria-describedby={
                i === 1
                  ? "password-help"
                  : i === 2 && mismatch
                    ? "password-error"
                    : undefined
              }
              onChange={(e) => {
                setValues({ ...values, [key]: e.target.value });
                setMismatch(false);
                update.reset();
              }}
            />
            {i === 1 && (
              <PasswordStrength id="password-help" value={values.newPassword} />
            )}
          </div>
        ))}
        {user?.twoFactorEnabled && (
          <p className="mini row">
            <ShieldCheck size={18} />
            You’ll confirm this change with your authenticator.
          </p>
        )}
        {(mismatch || update.isError) && (
          <p className="tip alert" id="password-error" role="alert">
            {mismatch
              ? "The new passwords do not match."
              : update.error?.message}
          </p>
        )}
        <div className="formend">
          <Link href="/profile/security" className="link">
            Cancel
          </Link>
          <button className="primary" type="submit" disabled={update.isPending}>
            {update.isPending ? "Changing…" : "Change password"}
            <ArrowRight className="ico" />
          </button>
        </div>
      </form>
      <TwoFactorModal />
    </>
  );
}
