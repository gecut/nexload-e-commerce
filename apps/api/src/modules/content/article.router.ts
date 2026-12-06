import { cms, publicProcedures } from "@/shared/lib";

export const contentRouter = {
  getArticle: publicProcedures.content.getArticle.handler(({ input, }) => cms.operations.content.getArticle(input)),
  listArticles: publicProcedures.content.listArticles.handler(({ input, }) => cms.operations.content.listArticles(input)),
};
