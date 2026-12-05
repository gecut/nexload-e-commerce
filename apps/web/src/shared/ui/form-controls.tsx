"use client";

import type {
  ButtonProps,
  CheckboxProps,
  InputProps,
  SelectProps,
  TextAreaProps,
  TextFieldProps,
} from "@heroui/react";

import {
  Button,
  Checkbox,
  Description,
  FieldError,
  Input,
  Label,
  ListBox,
  Select,
  TextArea,
  TextField,
} from "@heroui/react";
import { cn } from "@heroui/styles";

/** The label, hint, error and required mark every field in the set shares. */
type FormFieldSlots = {
  description?: string;
  error?: string;
  isRequired?: boolean;
  label: string;
};

type FormFieldProps = Omit<
  TextFieldProps,
  "children" | "className" | "isRequired"
> &
  FormFieldSlots & {
    children: React.ReactNode;
    className?: string;
  };

type FormSelectOption = { id: string; label: string };

type FormSelectProps = Omit<
  SelectProps<FormSelectOption>,
  "children" | "className" | "isRequired" | "items"
> &
  FormFieldSlots & {
    className?: string;
    options: ReadonlyArray<FormSelectOption>;
  };

type FormCheckboxProps = Omit<
  CheckboxProps,
  "children" | "className" | "isRequired"
> &
  FormFieldSlots & {
    className?: string;
  };

type FormInputProps = InputProps;
type FormNumberInputProps = Omit<InputProps, "dir" | "inputMode" | "type">;
type FormTextAreaProps = TextAreaProps;

type SubmitButtonProps = Omit<
  ButtonProps,
  "className" | "isPending" | "type"
> & {
  className?: string;
  isPending?: boolean;
  /** Shown while pending; a node lets a caller add a spinner beside the text. */
  pendingLabel: React.ReactNode;
  type?: "button" | "submit";
  children: React.ReactNode;
};

/**
 * The label with its required mark. The star is decoration; screen readers
 * hear «الزامی» instead. HeroUI's own CSS star is turned off so it shows once.
 */
function FieldLabel({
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
function FieldMessages({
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

export function FormField({
  children,
  className = "",
  description,
  error,
  isRequired,
  label,
  ...props
}: FormFieldProps) {
  return (
    <TextField
      className={className}
      isInvalid={Boolean(error)}
      isRequired={isRequired}
      {...props}
    >
      <FieldLabel isRequired={isRequired} label={label} />
      {children}
      <FieldMessages description={description} error={error} />
    </TextField>
  );
}

export function FormSelect({
  className = "",
  description,
  error,
  isRequired,
  label,
  options,
  variant = "secondary",
  ...props
}: FormSelectProps) {
  return (
    <Select
      className={className}
      fullWidth
      isInvalid={Boolean(error)}
      isRequired={isRequired}
      variant={variant}
      {...props}
    >
      <FieldLabel isRequired={isRequired} label={label} />
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <FieldMessages description={description} error={error} />
      <Select.Popover>
        <ListBox>
          {options.map((option) => (
            <ListBox.Item
              key={option.id}
              id={option.id}
              textValue={option.label}
            >
              {option.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

export function FormCheckbox({
  className = "",
  description,
  error,
  isRequired,
  label,
  ...props
}: FormCheckboxProps) {
  return (
    <Checkbox
      className={className}
      isInvalid={Boolean(error)}
      isRequired={isRequired}
      {...props}
    >
      <Checkbox.Content>
        <Checkbox.Control>
          <Checkbox.Indicator />
        </Checkbox.Control>
        <FieldLabel isRequired={isRequired} label={label} />
      </Checkbox.Content>
      <FieldMessages description={description} error={error} />
    </Checkbox>
  );
}

export function FormInput({
  className = "",
  variant = "secondary",
  ...props
}: FormInputProps) {
  return <Input className={className} variant={variant} {...props} />;
}

/** A whole-number input: digits stay left to right inside the RTL page. */
export function FormNumberInput(props: FormNumberInputProps) {
  return <FormInput dir="ltr" inputMode="numeric" type="text" {...props} />;
}

/** A text area at least `min-h-32` tall; a caller's `min-h-*` replaces it (tailwind-merge). */
export function FormTextArea({
  className,
  variant = "secondary",
  ...props
}: FormTextAreaProps) {
  return (
    <TextArea
      className={cn("min-h-32", className)}
      variant={variant}
      {...props}
    />
  );
}

export function SubmitButton({
  children,
  className = "",
  isDisabled = false,
  isPending = false,
  pendingLabel,
  type = "submit",
  variant = "primary",
  ...props
}: SubmitButtonProps) {
  return (
    <Button
      className={`w-full font-semibold ${className}`.trim()}
      // A caller's isDisabled adds to the pending state; it never re-enables a pending button.
      isDisabled={isPending || isDisabled}
      isPending={isPending}
      type={type}
      variant={variant}
      {...props}
    >
      {isPending ? pendingLabel : children}
    </Button>
  );
}
