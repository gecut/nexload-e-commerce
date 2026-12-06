// The handler answers 405 for every method other than POST.
export { contentRevalidateHandler as GET, contentRevalidateHandler as POST } from "@/modules/content/server";
