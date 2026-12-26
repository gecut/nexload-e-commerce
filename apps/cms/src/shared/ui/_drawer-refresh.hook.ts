import { useDocumentDrawerContext, useDocumentInfo, useForm } from "@payloadcms/ui";
import { useEffect, useRef } from "react";

import { hidesStoredChange, storedChanges } from "./_stored-changes.util";
import { readStoredDocument } from "./_stored-document.adapter";

/**
 * Brings a form in a drawer up to date after a deed; null when the form is a page of its own. A route refresh does not
 * reach the drawer, and it would drop unsaved text of the page behind. So the entry is read, its new values go into
 * the form beside what the person has typed, and the opener hears of it as after a save. `onNewDate` runs before the
 * date of the entry changes; the date stays when the entry holds a change that the form does not take over. The
 * promise fails when the entry cannot be read.
 */
export function useDrawerRefresh(onNewDate: () => void): (() => Promise<void>) | null {
  const { onSave: tellOpener } = useDocumentDrawerContext();
  const { collectionSlug, data, id, setData } = useDocumentInfo();
  const { dispatchFields, getFields } = useForm();
  const isOpen = useRef(false);

  useEffect(() => {
    isOpen.current = true;

    return () => {
      isOpen.current = false;
    };
  }, []);

  if (!tellOpener || !collectionSlug || id === undefined) return null;

  return async () => {
    const stored = await readStoredDocument(collectionSlug, id);

    // The drawer may be closed by now, or show another entry. The table behind it still has the old row.
    if (isOpen.current) {
      const fields = getFields();
      // Payload compares this date at the next typing, and would take the deed for a change by somebody else. When
      // somebody else did change what the form still shows as before, the old date stays, so that Payload asks.
      const updatedAt = hidesStoredChange(fields, stored) ? data?.updatedAt : stored.updatedAt;

      for (const { path, value } of storedChanges(fields, stored)) {
        dispatchFields({ initialValue: value, path, type: "UPDATE", value });
      }
      if (updatedAt !== data?.updatedAt) onNewDate();
      setData({ ...stored, updatedAt });
    }
    await tellOpener({ doc: stored, operation: "update", result: stored });
  };
}
