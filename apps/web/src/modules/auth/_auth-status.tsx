import { Alert } from "@heroui/react";

type AuthStatusProps = {
  children: React.ReactNode;
  tone?: "error" | "info";
};

export function AuthStatus({ children, tone = "error" }: AuthStatusProps) {
  const status = tone === "error" ? "danger" : "default";

  return (
    <Alert aria-live="polite" status={status}>
      <Alert.Content>
        <Alert.Description>{children}</Alert.Description>
      </Alert.Content>
    </Alert>
  );
}
