import type { customOrderColors, customOrderMaterials, LogoPlacement } from "./studio.constants";
export type CustomOrderFormState = {
  model: string;
  template: string | null;
  material: (typeof customOrderMaterials)[number];
  color: (typeof customOrderColors)[number]["id"];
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
export type CustomOrderFieldSetter = <K extends keyof CustomOrderFormState>(
  key: K,
  value: CustomOrderFormState[K],
) => void;
