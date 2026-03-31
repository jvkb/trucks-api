import { IsEnum, IsIn, IsInt, IsOptional, IsString, Max, Min, MinLength } from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { TruckStatus } from "../truck.entity";
import type { SortOrder } from "../trucks.service.types";

export class GetManyTrucksQueryDTO {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  public page?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 25 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  public itemsPerPage?: number;

  @ApiPropertyOptional({ example: "Scania" })
  @IsString()
  @MinLength(1)
  @IsOptional()
  public name?: string;

  @ApiPropertyOptional({ example: "TRK" })
  @IsString()
  @MinLength(1)
  @IsOptional()
  public uniqueCode?: string;

  @ApiPropertyOptional({ enum: TruckStatus })
  @IsEnum(TruckStatus)
  @IsOptional()
  public status?: TruckStatus;

  @ApiPropertyOptional({ enum: ["name", "uniqueCode", "status"], default: "name" })
  @IsIn(["name", "uniqueCode", "status"])
  @IsOptional()
  public sortBy?: "name" | "uniqueCode" | "status";

  @ApiPropertyOptional({ enum: ["ASC", "DESC"], default: "ASC" })
  @IsIn(["ASC", "DESC"])
  @IsOptional()
  public sortOrder?: SortOrder;
}
