import { IsAlphanumeric, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { TruckStatus } from "../truck.entity";

export class CreateTruckDTO {
  @ApiProperty({ example: "Scania Truck", minLength: 2, maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(100)
  public name: string;

  @ApiProperty({ example: "TRK001", minLength: 2, maxLength: 20 })
  @IsAlphanumeric()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(20)
  public uniqueCode: string;

  @ApiPropertyOptional({ enum: TruckStatus, default: TruckStatus.OUT_OF_SERVICE })
  @IsEnum(TruckStatus)
  @IsOptional()
  public status?: TruckStatus;

  @ApiPropertyOptional({ example: "Main delivery truck for northern routes", maxLength: 500, nullable: true })
  @ValidateIf((obj: CreateTruckDTO) => obj.description !== null)
  @IsString()
  @IsOptional()
  @MaxLength(500)
  public description?: string | null;
}
