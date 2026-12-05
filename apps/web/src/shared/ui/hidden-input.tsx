export type HiddenInputProps = {
  name: string;
  value: string;
};

/** A hidden form value, such as a filter a GET form must keep; modules use this instead of a raw input. */
export function HiddenInput({ name, value }: HiddenInputProps) {
  return <input name={name} type="hidden" value={value} />;
}
