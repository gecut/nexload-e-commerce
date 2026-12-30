"use client";

import type { ReactNode } from "react";

import { useCallback, useState } from "react";

import type { AccountGateRequest, OpenAccountGate } from "@/shared/lib/client";

import { AccountGateContext } from "@/shared/lib/client";
import { LatePart } from "@/shared/ui";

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
  const [request, setRequest] = useState<AccountGateRequest | null>(null);
  const [isOpen, setOpen] = useState(false);

  const open = useCallback<OpenAccountGate>((next) => {
    setRequest(next);
    setOpen(true);
  }, []);

  function signedIn() {
    setOpen(false);
    request?.onSignedIn();
  }

  return (
    <AccountGateContext.Provider value={open}>
      {children}
      <LatePart isOpen={isOpen} load={loadGateDialog} onUnavailable={() => setOpen(false)}>
        {(AccountGateDialog) => (
          <AccountGateDialog
            isOpen={isOpen}
            onOpenChange={setOpen}
            onSignedIn={signedIn}
            reason={request?.reason ?? null}
          />
        )}
      </LatePart>
    </AccountGateContext.Provider>
  );
}
