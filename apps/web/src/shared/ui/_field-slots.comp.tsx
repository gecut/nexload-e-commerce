import { Description, FieldError, Label } from "@heroui/react";

/** The label, hint, error and required mark every field in the set shares. */
export type FormFieldSlots = {
  description?: string;
  error?: string;
  isRequired?: boolean;
  label: string;
};

/**
 * The label with its required mark. The star is decoration; screen readers
 * hear «الزامی» instead. HeroUI's own CSS star is turned off so it shows once.
 */
export function FormFieldLabel({
  isRequired,
  label,
}: Pick<FormFieldSlots, "isRequired" | "label">) {
  return (
    <Label className="after:content-none">
      {label}
      {isRequired ? (
        <>
          <span aria-hidden="true" className="text-danger ms-0.5">
            *
          </span>
          <span className="sr-only">الزامی</span>
        </>
      ) : null}
    </Label>
  );
}

/** The hint and the error text; React Aria binds both with aria-describedby. */
export function FormFieldMessages({
  description,
  error,
}: Pick<FormFieldSlots, "description" | "error">) {
  return (
    <>
      {description ? <Description>{description}</Description> : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </>
  );
}
