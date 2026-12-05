import { Button, type ButtonProps } from "@heroui/react";
import { cn } from "@heroui/styles";

export type TextButtonProps = Omit<
  ButtonProps,
  "className" | "isIconOnly" | "size" | "variant"
> & {
  className?: string;
};

/**
 * A button drawn as inline text or a bare icon (a link-like action, a trash
 * icon). Its visible box hugs the content; `hit-area` keeps the touch target
 * at 44 px on coarse pointers. Padding classes in `className` win over `p-0`.
 */
export function TextButton({ className, ...props }: TextButtonProps) {
  return (
    <Button
      {...props}
      className={cn("hit-area p-0", className)}
      variant="ghost"
    />
  );
}
