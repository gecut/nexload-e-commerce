import { createLegalRoute } from "@/modules/content/server";

const { generateMetadata, LegalRoute } = createLegalRoute("terms");

export { generateMetadata };

export default LegalRoute;
