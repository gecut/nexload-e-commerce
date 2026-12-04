import { ContentPage } from "./content-page";

type LegalPageProps = {
  content: unknown
  title: string
  updatedOn: string | null
};

export function LegalPage(props: LegalPageProps) {
  return <ContentPage {...props} />;
}
