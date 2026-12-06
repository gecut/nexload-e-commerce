export type StudioStage = "start" | "customize" | "details" | "review";
export type LogoPlacement = "front" | "side";

export const customOrderModels = [
  {
    id: "classic",
    title: "کلاه کپ کلاسیک",
    description: "فرم روزمره با نقاب صاف و ساختار سبک",
    tone: "#dfe6f5",
  },
  {
    id: "sport",
    title: "کلاه اسپرت پنلی",
    description: "پنل‌های تنفس‌پذیر برای استفادهٔ طولانی",
    tone: "#d7e9e3",
  },
  {
    id: "bucket",
    title: "کلاه باکت",
    description: "فرم نرم و مناسب رویدادهای برندمحور",
    tone: "#f2dfd4",
  },
] as const;

export const customOrderTemplates = [
  {
    id: "team",
    title: "تیم سازمانی",
    description: "ساده، خوانا و مناسب استفادهٔ روزانه",
    tone: "#27327d",
  },
  {
    id: "event",
    title: "رویداد تابستانی",
    description: "رنگ روشن با جای لوگوی برجسته",
    tone: "#e79a54",
  },
  {
    id: "minimal",
    title: "مینیمال برند",
    description: "تمرکز روی لوگو و هویت بصری",
    tone: "#aeb8d3",
  },
] as const;

export const customOrderMaterials = [
  "کتان سبک",
  "پلی‌استر تنفس‌پذیر",
  "مخمل کبریتی",
] as const;
export const customOrderColors = [
  { id: "navy", title: "سرمه‌ای", value: "#27327d" },
  { id: "sand", title: "کرم شنی", value: "#d7c4a8" },
  { id: "mint", title: "سبز نعنایی", value: "#a8d1c3" },
  { id: "coral", title: "مرجانی", value: "#d98573" },
] as const;

export const customOrderPlacements: Array<{
  id: LogoPlacement;
  title: string;
  description: string;
}> = [
  { id: "front", title: "مرکز پیشانی", description: "ناحیهٔ مجاز جلوی کلاه" },
  { id: "side", title: "کنار کلاه", description: "نوار کناری نزدیک گوش" },
];

// Illustrative combinations only; not manufacturing specifications.
export const customOrderDemoOptions: Record<
  string,
  {
    materials: readonly string[];
    colors: readonly string[];
    placements: readonly LogoPlacement[];
  }
> = {
  classic: {
    materials: customOrderMaterials,
    colors: ["navy", "sand", "mint", "coral"],
    placements: ["front", "side"],
  },
  sport: {
    materials: ["پلی‌استر تنفس‌پذیر"],
    colors: ["navy", "mint"],
    placements: ["front", "side"],
  },
  bucket: {
    materials: ["کتان سبک", "مخمل کبریتی"],
    colors: ["sand", "coral"],
    placements: ["front"],
  },
};
