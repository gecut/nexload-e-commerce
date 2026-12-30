/** Tells the password manager of the browser whose new password a form saves, when the name stands in no field. */
export function HiddenUsername({ value }: { value: string }) {
  return <input autoComplete="username" hidden readOnly type="text" value={value} />;
}
