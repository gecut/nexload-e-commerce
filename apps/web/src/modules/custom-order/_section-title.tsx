export function SectionTitle({ title, text }: { title: string; text: string }) {
  return (
    <div className="mb-6">
      <h2 className="text-2xl font-black">{title}</h2>
      <p className="text-muted mt-2 text-sm leading-7">{text}</p>
    </div>
  );
}
