"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * The wait of a sign-in form. After a sign-in it lasts until the visitor leaves the page. Back and forward show the same
 * page again, so the form is made ready for that moment: `clearForm` takes the used code or password away.
 */
export function useSignInPending(
  /** Must be stable. */
  clearForm: () => void,
) {
  const [isPending, setPending] = useState(false);
  const isSignedInRef = useRef(false);

  useEffect(() => () => {
    if (!isSignedInRef.current) return;
    isSignedInRef.current = false;
    setPending(false);
    clearForm();
  }, [clearForm]);

  return {
    isPending,
    setPending,
    /** Call it when the shop has signed the visitor in. */
    waitUntilLeft: useCallback(() => {
      isSignedInRef.current = true;
    }, []),
  };
}
