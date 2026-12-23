"use client";
import { useState, useEffect, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Mail, Phone, UserRound, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useAuthStore } from "@/lib/auth-store";
import {
  createProfileDraft,
  profileHasChanges,
  syncProfileDraft,
  type ProfileFields,
} from "@/lib/account-profile";
import { requireSuccess } from "@/lib/query-result";
import { UserService } from "@/services/user-service";
import { useTwoFactorModal } from "@/components/two-factor-modal";
import {
  AccountLink,
  SectionTitle,
  VerificationStatus,
} from "@/components/forge/account-shell";
import { AccountDelete } from "@/components/forge/account-delete";

export default function EditProfilePage() {
  const { user, refetchUser, isEmailVerified } = useAuth();
  const { requestTwoFactor, TwoFactorModal } = useTwoFactorModal();
  const queryClient = useQueryClient();
  const form = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(() => createProfileDraft(user));
  useEffect(() => {
    if (user) setDraft((current) => syncProfileDraft(current, user));
  }, [user]);
  const dirty = profileHasChanges(draft);
  const update = useMutation({
    mutationFn: async (values: ProfileFields) => {
      const token = user?.twoFactorEnabled
        ? await requestTwoFactor(form.current)
        : undefined;
      if (user?.twoFactorEnabled && !token)
        throw new Error(
          "Verification cancelled. Your changes have not been saved.",
        );
      return UserService.updateMe(values, token || undefined).then(
        requireSuccess,
      );
    },
    onSuccess: ({ data }, submitted) => {
      if (!user || useAuthStore.getState().user?.id !== user.id) return;
      const latest = { ...user, ...submitted, ...data };
      setDraft(createProfileDraft(latest));
      useAuthStore.getState().updateUser(latest);
      queryClient.setQueryData(["me", user.id], {
        data: latest,
        error: null,
        status: 200,
      });
      refetchUser();
    },
  });
  function edit(field: "name" | "phone", value: string) {
    setDraft((current) => ({
      ...current,
      values: { ...current.values, [field]: value },
    }));
    update.reset();
  }
  const busy = update.isPending;
  return (
    <>
      <section className="account-section">
        <SectionTitle title="My profile" />
        <p className="intro">Keep your contact details up to date.</p>
        <form
          className="fields"
          aria-label="Profile information"
          ref={form}
          tabIndex={-1}
          data-auth-challenge-return
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy && dirty && isEmailVerified) update.mutate(draft.values);
          }}
        >
          <div className="field">
            <label htmlFor="profile-name">Full name</label>
            <div className="inputwrap">
              <UserRound />
              <input
                id="profile-name"
                autoComplete="name"
                required
                disabled={busy}
                value={draft.values.name}
                onChange={(e) => edit("name", e.target.value)}
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="profile-phone">Phone number (optional)</label>
            <div className="inputwrap">
              <Phone />
              <input
                id="profile-phone"
                type="tel"
                autoComplete="tel"
                disabled={busy}
                value={draft.values.phone}
                onChange={(e) => edit("phone", e.target.value)}
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="profile-email">Email address</label>
            <div className="inputwrap">
              <Mail />
              <input
                id="profile-email"
                type="email"
                autoComplete="email"
                readOnly
                value={user?.email || ""}
                aria-describedby="profile-email-note"
              />
            </div>
          </div>
          <div className="row split">
            <VerificationStatus />
            <span className="mini" id="profile-email-note">
              Email is read-only
            </span>
          </div>
          {!isEmailVerified ? (
            <p className="warning">Verify your email before saving changes.</p>
          ) : (
            user?.twoFactorEnabled && (
              <p className="row mini">
                <ShieldCheck size={18} />
                You’ll confirm this change with your authenticator.
              </p>
            )
          )}
          {update.isError && (
            <div role="alert" className="tip alert">
              {update.error.message}
            </div>
          )}
          <div className="formend">
            <span role="status" className="mini">
              {busy
                ? "Saving your profile…"
                : dirty
                  ? "Unsaved changes"
                  : update.isSuccess
                    ? "Your profile changes are saved."
                    : "No unsaved changes"}
            </span>
            <div className="row">
              <button
                type="button"
                className="link"
                disabled={busy || !dirty}
                onClick={() => {
                  setDraft((current) => ({
                    ...current,
                    values: current.baseline,
                  }));
                  update.reset();
                }}
              >
                Reset
              </button>
              <button
                className="primary"
                type="submit"
                disabled={busy || !dirty || !isEmailVerified}
              >
                Save changes
                <ArrowRight className="ico" />
              </button>
            </div>
          </div>
        </form>
      </section>
      <section className="account-section">
        <SectionTitle title="Sign-in & security" />
        <div className="setting">
          <div>
            <h3>Password</h3>
            <p>Update your sign-in password.</p>
          </div>
          <AccountLink href="/profile/change-password">
            Change password
          </AccountLink>
        </div>
        <div className="setting">
          <div>
            <h3>Two-factor authentication</h3>
            <p>
              {user?.twoFactorEnabled === undefined
                ? "Status unconfirmed"
                : user.twoFactorEnabled
                  ? "Authenticator enabled"
                  : "Two-factor authentication is off."}
            </p>
          </div>
          <AccountLink href="/profile/security">Manage</AccountLink>
        </div>
        <AccountDelete disabled={busy} />
      </section>
      <TwoFactorModal />
    </>
  );
}
