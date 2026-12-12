import type { GlobalConfig } from "payload";

import { contactChannelsEntity } from "@repo/schema/content/contact-channels";

import { contactChannelsTags, revalidator } from "@/modules/integration";
import { publicRead, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

import { validateContactChannels } from "./_contact-channels.before-validate";

export const ContactChannelsGlobal: GlobalConfig = {
  slug: "contact-channels",
  label: "راه‌های ارتباطی",
  access: { read: publicRead, update: staffOnly },
  admin: { group: "محتوا", },
  fields: payloadFields(contactChannelsEntity).all(),
  hooks: {
    ...revalidator.globalHooks("contact-channels", { tags: contactChannelsTags, },),
    beforeValidate: [validateContactChannels,],
  },
};
