import type { colors, materials, LogoPlacement } from "./custom-order-data";
export type FormState = {
  model: string;
  template: string | null;
  material: (typeof materials)[number];
  color: (typeof colors)[number]["id"];
  placement: LogoPlacement;
  logoUrl: string | null;
  logoName: string;
  logoScale: number;
  logoOffset: number;
  logoY: number;
  logoFile: File | null;
  quantity: number;
  notes: string;
  fullName: string;
  phone: string;
  business: string;
};
export type FieldSetter = <K extends keyof FormState>(
  key: K,
  value: FormState[K],
) => void;
