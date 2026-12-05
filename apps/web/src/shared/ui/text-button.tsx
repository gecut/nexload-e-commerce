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
 *
 * A bare icon has no text, so an icon-only `TextButton` must pass `aria-label`
 * (the type cannot tell text children from an icon). Keep at least
 * (44 px − visible size) / 2 of free space around it so neighbouring hit
 * areas do not overlap. To span a row, place it in a flex parent with
 * `flex-1`: `hit-area` sets `width: auto`.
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
