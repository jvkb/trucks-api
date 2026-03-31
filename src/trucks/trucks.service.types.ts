import { TruckStatus } from "./truck.entity";
import { Pagination } from "../pagination/pagination.types";

export type CreateTruckPayload = {
  name: string;
  uniqueCode: string;
  status?: TruckStatus;
  description?: string | null;
};

export type UpdateTruckPayload = Partial<CreateTruckPayload>;

export type SortOrder = "ASC" | "DESC";

export type GetManyTrucksOptions = {
  pagination?: Partial<Omit<Pagination, "totalNumberOfItems" | "numberOfPages">>;
  filters?: {
    name?: string;
    uniqueCode?: string;
    status?: TruckStatus;
  };
  sort: {
    sortBy?: "name" | "uniqueCode" | "status";
    sortOrder?: SortOrder;
  };
};
