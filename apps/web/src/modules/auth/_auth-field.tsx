"use client";

import type { InputProps, TextFieldProps } from "@heroui/react";

import { Button, Input, InputGroup } from "@heroui/react";
import {
  EyeClosed as EyeClosedIcon,
  Eye as EyeIcon,
} from "@solar-icons/react-perf/category/security/Linear";
import { useState } from "react";

import { FormField } from "@/shared/ui/form-controls";

type AuthFieldProps = Omit<
  TextFieldProps,
  "children" | "className" | "isRequired"
> & {
  className?: string;
  isRequired?: boolean;
  description?: string;
  inputProps?: InputProps;
  label: string;
  prefixIcon?: React.ReactNode;
  variant?: "primary" | "secondary";
};

export function AuthField({
  description,
  inputProps,
  label,
  prefixIcon,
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

  return (
    <FormField description={description} label={label} {...props}>
      {hasGroup ? (
        <InputGroup variant={variant}>
          {prefixIcon ? (
            <InputGroup.Prefix className="text-muted">
              {prefixIcon}
            </InputGroup.Prefix>
          ) : null}
          <InputGroup.Input {...inputProps} type={resolvedType} />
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
                  <EyeClosedIcon className="size-4" />
                ) : (
                  <EyeIcon className="size-4" />
                )}
              </Button>
            </InputGroup.Suffix>
          ) : null}
        </InputGroup>
      ) : (
        <Input variant={variant} {...inputProps} />
      )}
    </FormField>
  );
}
