import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const mediaEntity = defineEntity({
  name: "Media",
  fields: {
    alt: field.text({
      payload: {
        admin: { description: "در چند کلمه بنویسید در تصویر چه دیده می‌شود؛ مثلاً «کلاه نقاب‌دار مشکی».", },
        label: "توضیح تصویر",
      },
      required: true,
      trim: true,
    }),
    // No page of the shop reads it, so the panel does not show it.
    caption: field.textarea({ nullable: true, trim: true, }),
  },
});
