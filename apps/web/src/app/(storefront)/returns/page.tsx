import { createLegalRoute } from "@/modules/content/server";

const { generateMetadata, LegalRoute } = createLegalRoute("returns");

export { generateMetadata };

export default LegalRoute;
