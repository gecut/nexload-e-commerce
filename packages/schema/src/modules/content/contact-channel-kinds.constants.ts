// Kept apart from the entity so the handle rules and the entity can both read it without an import cycle.
export const contactChannelKinds = ["instagram", "telegram", "whatsapp", "eitaa", "bale", "rubika", "soroush", "aparat", "linkedin", "youtube", "x", "phone", "email"] as const;

export type ContactChannelKind = (typeof contactChannelKinds)[number];

export const contactChannelPlacements = ["banner", "fab", "footer", "contact-page"] as const;

export type ContactChannelPlacement = (typeof contactChannelPlacements)[number];

export const contactChannelKindLabels: Record<ContactChannelKind, string> = {
  instagram: "اینستاگرام",
  telegram: "تلگرام",
  whatsapp: "واتس‌اپ",
  eitaa: "ایتا",
  bale: "بله",
  rubika: "روبیکا",
  soroush: "سروش",
  aparat: "آپارات",
  linkedin: "لینکدین",
  youtube: "یوتیوب",
  x: "ایکس",
  phone: "تلفن",
  email: "ایمیل",
};

export const contactChannelPlacementLabels: Record<ContactChannelPlacement, string> = {
  banner: "نوار بالای سایت",
  fab: "دکمه گوشه صفحه",
  footer: "پایین سایت",
  "contact-page": "صفحه تماس",
};

export const socialContactKinds = contactChannelKinds.filter((kind): kind is Exclude<ContactChannelKind, "email" | "phone"> => kind !== "phone" && kind !== "email");
