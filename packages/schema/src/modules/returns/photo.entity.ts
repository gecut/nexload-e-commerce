import { defineEntity, field } from "@nexload-sdk/payload-schema";

/** A photo that the customer sent with a return request. The row owns the relation; the request shows it as a join. */
export const returnPhotoEntity = defineEntity({
  name: "ReturnPhoto",
  fields: {
    orderReturn: field.relationship({
      payload: { index: true, label: "درخواست بازگرداندن کالا", },
      relationTo: "order-returns",
      required: true,
    }),
  },
});
