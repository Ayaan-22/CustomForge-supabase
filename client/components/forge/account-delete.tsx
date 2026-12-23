"use client";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { UserService } from "@/services/user-service";
import { requireSuccess } from "@/lib/query-result";
import { useTwoFactorModal } from "@/components/two-factor-modal";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";

export function AccountDelete({ disabled = false }: { disabled?: boolean }) {
  const { user, logout, isEmailVerified } = useAuth();
  const { requestTwoFactor, TwoFactorModal } = useTwoFactorModal();
  const remove = useMutation({
    mutationFn: async () => {
      const token = user?.twoFactorEnabled
        ? await requestTwoFactor()
        : undefined;
      if (user?.twoFactorEnabled && !token)
        throw new Error(
          "Verification cancelled. Your account was not deleted.",
        );
      return UserService.deleteMe(token || undefined).then(requireSuccess);
    },
    onSuccess: () => {
      toast.success("Account deleted successfully");
      void logout();
    },
    onError: (error) => toast.error(error.message),
  });
  return (
    <div className="setting danger">
      <div>
        <h3>Delete account</h3>
        <p>Deleting your account is permanent.</p>
      </div>
      {isEmailVerified ? (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button
              type="button"
              className="link"
              disabled={disabled || remove.isPending}
            >
              {remove.isPending ? "Deleting…" : "Delete account"}
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent className="account-dialog danger">
            <AlertDialogHeader>
              <AlertDialogTitle>
                Delete your CustomForge account?
              </AlertDialogTitle>
              <AlertDialogDescription>
                This permanently deletes your account and cannot be undone.{" "}
                {user?.twoFactorEnabled
                  ? "You will also be asked for your authenticator code."
                  : "Cancel to keep your account."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep my account</AlertDialogCancel>
              <AlertDialogAction onClick={() => remove.mutate()}>
                Delete account
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : (
        <a className="link" href="/verify-email">
          Verify email first
        </a>
      )}
      <TwoFactorModal />
    </div>
  );
}
