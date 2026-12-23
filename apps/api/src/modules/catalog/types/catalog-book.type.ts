export interface CatalogBook {
  externalId: string;
  title: string;
  authors: string[];
  description?: string;
  cover?: string;
  publishedDate?: string;
}
