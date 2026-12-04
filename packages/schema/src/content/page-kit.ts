import { field } from "@nexload-sdk/payload-schema";

type LimitedTextOptions = { label: string; required?: boolean; };

type ImageFieldOptions = { label: string; required?: boolean; };

// The two SEO overrides every admin-managed page carries.
export function seoFields() {
  return {
    seoDescription: field.textarea({
      maxLength: 170,
      nullable: true,
      payload: { label: "توضیح سئو", },
    }),
    seoTitle: field.text({
      maxLength: 70,
      nullable: true,
      payload: { label: "عنوان سئو", },
      trim: true,
    }),
  };
}

export function limitedText(maxLength: number, options?: LimitedTextOptions,) {
  const required = options?.required === true;

  return field.text({
    maxLength,
    nullable: !required,
    payload: { label: options?.label, },
    required,
    trim: true,
  },);
}

export function limitedTextarea(maxLength: number, options?: LimitedTextOptions,) {
  const required = options?.required === true;

  return field.textarea({
    maxLength,
    nullable: !required,
    payload: { label: options?.label, },
    required,
    trim: true,
  },);
}

// An image from the media collection, which already requires alt text.
export function imageField(options: ImageFieldOptions,) {
  const required = options.required === true;

  return field.upload({
    nullable: !required,
    payload: { label: options.label, maxDepth: 1, },
    relationTo: "media",
    required,
  },);
}
