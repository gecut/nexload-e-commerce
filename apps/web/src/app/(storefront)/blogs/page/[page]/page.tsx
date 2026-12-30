export { BlogIndexRoutePage as default, generateBlogIndexRouteMetadata as generateMetadata } from "@/modules/articles/server";
export { buildPlaceholderPageParams as generateStaticParams } from "@/shared/lib";

// Stored complete: the first visit of an address waits for the page, so a missing one is a real 404.
export const ensureStatic = "navigation";
