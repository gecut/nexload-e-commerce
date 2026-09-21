type AuthStatusProps = {
  tone?: "error" | "info"
  children: React.ReactNode
};

export function AuthStatus({ children, tone = "error" }: AuthStatusProps) {
  const color = tone === "error" ? "text-danger" : "text-foreground/70";

  return (
    <p aria-live="polite" className={`rounded-field bg-overlay px-4 py-3 text-sm leading-7 ${color}`}>
      {children}
    </p>
  );
}
