"use client";

import type { ReactNode } from "react";

import { AccountGateContext } from "@/shared/lib/client";
import { LatePart } from "@/shared/ui";

import { useAccountGateRequest } from "./account-gate.feature.client";

// The dialog holds the whole sign-in form, so it comes after the page or with the first request.
const loadGateDialog = () => import("./_account-gate-dialog.comp.client").then((module) => module.AccountGateDialog);

/**
 * Mounts the storefront's single account gate and serves `useAccountGate()` to everything below it.
 *
 * **Purpose.** One modal for every account-only action, so each feature asks for a sign-in the same
 * way and never navigates away to do it.
 *
 * **Usage.** Mount it once, high in the client tree (`StorefrontProviders` does), above every caller
 * of `useAccountGate()`, the cart included. Features never render it or the dialog themselves.
 *
 * @example
 * <AccountGateProvider>
 *   <CartProvider>{children}</CartProvider>
 * </AccountGateProvider>
 */
export function AccountGateProvider({ children }: { children: ReactNode }) {
  const { close, isOpen, open, reason, sentCodesRef, signedIn, signInWithPassword } = useAccountGateRequest();

  return (
    <AccountGateContext.Provider value={open}>
      {children}
      <LatePart isOpen={isOpen} load={loadGateDialog} onUnavailable={close}>
        {(AccountGateDialog) => (
          <AccountGateDialog
            isOpen={isOpen}
            onOpenChange={(next) => {
              if (!next) close();
            }}
            onPasswordSignIn={signInWithPassword}
            onSignedIn={signedIn}
            reason={reason}
            sentCodesRef={sentCodesRef}
          />
        )}
      </LatePart>
    </AccountGateContext.Provider>
  );
}
