export type Paged<T> = {
  data: T[];
  nextPage: number | null;
  total?: number;
};

export type Item = {
  id: string;
  name: string;
  createdAt: string;
};
