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
  admin: {
    description: "شماره‌ها و شبکه‌های اجتماعی فروشگاه. برای هر کدام تعیین کنید کجای سایت دیده شود.",
  },
  fields: payloadFields(contactChannelsEntity).all(),
  hooks: {
    ...revalidator.globalHooks("contact-channels", { tags: contactChannelsTags, },),
    beforeValidate: [validateContactChannels,],
  },
};
