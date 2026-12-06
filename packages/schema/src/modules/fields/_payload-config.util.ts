export function splitReservedFieldProps<
  TField extends { defaultValue?: unknown, name: string }
> (config: TField): {
  defaultValue: TField["defaultValue"]
  payload: Omit<TField, "defaultValue" | "name">
} {
  const { defaultValue, name, ...payload } = config;
  void name;

  return { defaultValue, payload, };
}

// Payload `required` follows the top-level option, defaulting to `!nullable`;
// it replaces any `overrides.required` the caller passed.
export function resolveFieldPresence<
  TOptions extends {
    nullable?: boolean
    overrides?: object
    required?: boolean
  }
> (options: TOptions) {
  const { nullable = false, required = !nullable, ...factoryOptions } = options;

  return {
    factoryOptions,
    nullable,
    overrides: { ...factoryOptions.overrides, required, },
  };
}
