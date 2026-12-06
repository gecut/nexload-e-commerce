import { defineEntity, field } from "@nexload-sdk/payload-schema";

export const mediaEntity = defineEntity({
  name: "Media",
  fields: {
    alt: field.text({ required: true, trim: true, }),
    caption: field.textarea({ nullable: true, trim: true, }),
  },
});
