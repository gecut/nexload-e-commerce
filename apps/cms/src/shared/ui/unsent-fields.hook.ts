import { useFormFields, useFormInitializing } from "@payloadcms/ui";
import { useEffect } from "react";

/**
 * Keeps these fields out of what the form sends. A field that only a deed may change is drawn without a box, but
 * Payload would send its old value with every save, over what a deed has stored meanwhile.
 *
 * Every new state of the form, such as after a refresh, forgets the mark, so it is set again whenever it is missing.
 */
export function useUnsentFields(paths: readonly string[]): void {
  // The form puts its first state in once more while it mounts, and that would take the mark away unseen.
  const isInitializing = useFormInitializing();
  const dispatch = useFormFields(([, dispatchFields]) => dispatchFields);
  const unmarked = useFormFields(([fields]) => (
    paths.filter((path) => fields[path] && !fields[path].disableFormData).join(" ")
  ));

  useEffect(() => {
    if (isInitializing || unmarked === "") return;
    for (const path of unmarked.split(" ")) dispatch({ disableFormData: true, path, type: "UPDATE" });
  }, [dispatch, isInitializing, unmarked]);
}
