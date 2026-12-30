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
  const isLeftRef = useRef(false);

  const makeReady = useCallback(() => {
    isSignedInRef.current = false;
    setPending(false);
    clearForm();
  }, [clearForm]);

  useEffect(() => {
    isLeftRef.current = false;

    return () => {
      isLeftRef.current = true;
      if (isSignedInRef.current) makeReady();
    };
  }, [makeReady]);

  return {
    isPending,
    setPending,
    /** Call it when the shop has signed the visitor in. */
    waitUntilLeft: useCallback(() => {
      isSignedInRef.current = true;
      // The answer came after the visitor left the page.
      if (isLeftRef.current) makeReady();
    }, [makeReady]),
  };
}
