import { ApiProperty } from "@nestjs/swagger";

export class PaginationSwagger {
  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 25 })
  itemsPerPage: number;

  @ApiProperty({ example: 4 })
  numberOfPages: number;

  @ApiProperty({ example: 100 })
  totalNumberOfItems: number;
}
