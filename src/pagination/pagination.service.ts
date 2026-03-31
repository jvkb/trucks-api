import { Injectable } from "@nestjs/common";
import { Repository, FindManyOptions, ObjectLiteral } from "typeorm";
import { PaginatedResult, PaginateOptions } from "./pagination.types";

@Injectable()
export class PaginationService {
  public async paginate<T extends ObjectLiteral>(
    repository: Repository<T>,
    options: PaginateOptions,
    findOptions?: FindManyOptions<T>,
  ): Promise<PaginatedResult<T>> {
    const { page, itemsPerPage } = options;

    const [data, totalNumberOfItems] = await repository.findAndCount({
      ...findOptions,
      skip: (page - 1) * itemsPerPage,
      take: itemsPerPage,
    });

    return {
      data,
      pagination: {
        page,
        itemsPerPage,
        totalNumberOfItems,
        numberOfPages: Math.ceil(totalNumberOfItems / itemsPerPage),
      },
    };
  }
}
