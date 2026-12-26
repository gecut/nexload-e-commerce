import { field } from "@nexload-sdk/payload-schema";

type LimitedTextOptions<TRequired extends boolean,> = { label: string; required?: TRequired; };

type ImageFieldOptions<TRequired extends boolean,> = { label: string; required?: TRequired; };

// A required field is never null; any other field is nullable. The literal `required` carries this into the inferred schema type.
type NullableUnlessRequired<TRequired extends boolean,> = TRequired extends true ? false : true;

function nullableUnlessRequired<TRequired extends boolean,>(required: TRequired | undefined,) {
  return (required !== true) as NullableUnlessRequired<TRequired>;
}

// The two SEO overrides every admin-managed page carries.
export function seoFields() {
  return {
    seoDescription: field.textarea({
      maxLength: 170,
      nullable: true,
      payload: { admin: { description: "یک یا دو جمله؛ حداکثر ۱۷۰ حرف.", }, label: "توضیح در گوگل", },
    }),
    seoTitle: field.text({
      maxLength: 70,
      nullable: true,
      payload: { admin: { description: "حداکثر ۷۰ حرف.", }, label: "عنوان در گوگل", },
      trim: true,
    }),
  };
}

export function limitedText<const TRequired extends boolean = false,>(
  maxLength: number,
  options?: LimitedTextOptions<TRequired>,
) {
  const required = options?.required;

  return field.text<NullableUnlessRequired<TRequired>, TRequired>({
    maxLength,
    nullable: nullableUnlessRequired(required,),
    payload: { label: options?.label, },
    required: required ?? (false as TRequired),
    trim: true,
  },);
}

export function limitedTextarea<const TRequired extends boolean = false,>(
  maxLength: number,
  options?: LimitedTextOptions<TRequired>,
) {
  const required = options?.required;

  return field.textarea<NullableUnlessRequired<TRequired>, TRequired>({
    maxLength,
    nullable: nullableUnlessRequired(required,),
    payload: { label: options?.label, },
    required: required ?? (false as TRequired),
    trim: true,
  },);
}

// An image from the media collection, which already requires alt text.
export function imageField<const TRequired extends boolean = false,>(options: ImageFieldOptions<TRequired>,) {
  const required = options.required;

  return field.upload({
    nullable: nullableUnlessRequired(required,),
    payload: { label: options.label, maxDepth: 1, },
    relationTo: "media",
    required: required ?? (false as TRequired),
  },);
}
