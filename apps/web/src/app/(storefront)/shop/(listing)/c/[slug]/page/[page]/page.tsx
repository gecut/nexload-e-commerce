export { CategoryRoutePage as default, generateCategoryRouteMetadata as generateMetadata } from "@/modules/catalog/server";
export { buildPlaceholderSlugPageParams as generateStaticParams } from "@/shared/lib";

// Stored complete: the first visit of an address waits for the page, so a missing one is a real 404.
export const ensureStatic = "navigation";
