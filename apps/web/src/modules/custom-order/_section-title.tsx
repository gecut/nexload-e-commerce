export function SectionTitle({ title, text }: { title: string; text: string }) {
  return (
    <div className="mb-6">
      <h2 className="type-page-title">{title}</h2>
      <p className="text-muted mt-2 type-body">{text}</p>
    </div>
  );
}
