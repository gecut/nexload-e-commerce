type CatalogHiddenFieldsProps = {
  query: string;
  exclude: string[];
};

export function CatalogHiddenFields({
  query,
  exclude,
}: CatalogHiddenFieldsProps) {
  return Array.from(new URLSearchParams(query))
    .filter(([key]) => key !== "page" && !exclude.includes(key))
    .map(([key, value], index) => (
      <input key={`${key}-${index}`} name={key} type="hidden" value={value} />
    ));
}
