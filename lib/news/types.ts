export type NewsArticle = {
  url: string;
  title: string;
  description: string;
  press: string;
  domain: string;
  publishedAt: string;
};

export type SearchContext = {
  claimCreatedAt: Date;
  now: Date;
};

export interface NewsProvider {
  search(query: string, context: SearchContext): Promise<NewsArticle[]>;
}
