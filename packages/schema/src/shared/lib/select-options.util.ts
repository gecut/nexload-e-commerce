import { payloadFields } from "@nexload-sdk/payload-schema/payload";

/** For tests: the options of a select field of the entity, or `undefined` when the entity has no such select. */
export function optionsOf (entity: Parameters<typeof payloadFields>[0], name: string) {
  const found = payloadFields(entity).all()
    .find((candidate) => "name" in candidate && candidate.name === name);

  return found?.type === "select" ? found.options : undefined;
}

/** For tests: the options a select must show for the values, with the words of a label map. */
export function wordsAsOptions (values: readonly string[], labels: Record<string, string>) {
  return values.map((value) => ({ label: labels[value], value, }));
}
