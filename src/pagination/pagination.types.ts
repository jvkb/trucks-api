export type Pagination = {
  page: number;
  itemsPerPage: number;
  numberOfPages: number;
  totalNumberOfItems: number;
};

export type PaginatedResult<T> = {
  data: T[];
  pagination: Pagination;
};

export type PaginateOptions = {
  page: number;
  itemsPerPage: number;
};
