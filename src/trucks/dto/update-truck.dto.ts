import { PartialType } from "@nestjs/swagger";
import { IsOptional, IsString, MaxLength, ValidateIf } from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";
import { CreateTruckDTO } from "./create-truck.dto";

export class UpdateTruckDTO extends PartialType(CreateTruckDTO) {
  @ApiPropertyOptional({ example: "Main delivery truck for northern routes", maxLength: 500, nullable: true })
  @ValidateIf((obj: UpdateTruckDTO) => obj.description !== null)
  @IsString()
  @MaxLength(500)
  @IsOptional()
  public description?: string | null;
}
