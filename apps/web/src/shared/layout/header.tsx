import Link from "next/link";

import { siteAssets } from "@/shared/config/site";
import { StaticImage as Image } from "@/shared/ui/static-image";

import { HeaderClient } from "./_header-client";

export type NavigationItem = {
  label: string;
  newTab: boolean;
  url: string;
};

type HeaderProps = {
  navigation: NavigationItem[];
  storeName: string;
};

export function Header({ navigation, storeName }: HeaderProps) {
  return (
    <HeaderClient navigation={navigation} storeName={storeName}>
      <Link className="flex shrink-0 items-center gap-2" href="/">
        <Image alt={storeName} height={34} preload src={siteAssets.logo} width={34} />
        <span className="text-lg font-black lg:text-xl">{storeName}</span>
      </Link>
    </HeaderClient>
  );
}

