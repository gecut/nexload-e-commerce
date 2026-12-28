"use client";

import type { InputProps, TextFieldProps } from "@heroui/react";

import { Button, Input, InputGroup } from "@heroui/react";
import {
  Eye,
  EyeClosed,
} from "@solar-icons/react-perf/category/security/Linear";
import { useState } from "react";

import { FormField } from "@/shared/ui";

type AuthFieldProps = Omit<
  TextFieldProps,
  "children" | "className" | "isRequired"
> & {
  className?: string;
  isRequired?: boolean;
  description?: string;
  error?: string;
  inputProps?: InputProps;
  label: string;
  prefixIcon?: React.ReactNode;
  /** `lg`: the tall control (control-lg) with 16 px text, to sit beside `PhoneField` on the auth pages. */
  size?: "lg" | "md";
  variant?: "primary" | "secondary";
};

export function AuthField({
  description,
  inputProps,
  label,
  prefixIcon,
  size = "md",
  variant = "secondary",
  ...props
}: AuthFieldProps) {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const isPassword = inputProps?.type === "password";

  const resolvedType = isPassword
    ? isPasswordVisible
      ? "text"
      : "password"
    : inputProps?.type;

  const hasGroup = Boolean(prefixIcon || isPassword);
  const isLarge = size === "lg";
  const iconClassName = isLarge ? "size-5" : "size-4";

  return (
    <FormField description={description} label={label} {...props}>
      {hasGroup ? (
        <InputGroup
          className={isLarge ? "min-h-control-lg" : undefined}
          variant={variant}
        >
          {prefixIcon ? (
            <InputGroup.Prefix className="text-muted">
              {prefixIcon}
            </InputGroup.Prefix>
          ) : null}
          <InputGroup.Input
            className={isLarge ? "self-stretch text-base" : undefined}
            {...inputProps}
            type={resolvedType}
          />
          {isPassword ? (
            <InputGroup.Suffix className="ps-0 pe-2">
              <Button
                aria-label={
                  isPasswordVisible ? "مخفی‌سازی رمز عبور" : "نمایش رمز عبور"
                }
                className="text-muted hover:text-foreground size-control-sm min-w-control-sm"
                isIconOnly
                onPress={() => setIsPasswordVisible((prev) => !prev)}
                size="sm"
                type="button"
                variant="ghost"
              >
                {isPasswordVisible ? (
                  <EyeClosed className={iconClassName} />
                ) : (
                  <Eye className={iconClassName} />
                )}
              </Button>
            </InputGroup.Suffix>
          ) : null}
        </InputGroup>
      ) : (
        <Input
          className={isLarge ? "min-h-control-lg text-base" : undefined}
          variant={variant}
          {...inputProps}
        />
      )}
    </FormField>
  );
}
