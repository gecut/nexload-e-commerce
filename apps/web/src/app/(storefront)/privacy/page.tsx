import { createLegalRoute } from "@/modules/content/server";

const { generateMetadata, LegalRoute } = createLegalRoute("privacy");

export { generateMetadata };

export default LegalRoute;
