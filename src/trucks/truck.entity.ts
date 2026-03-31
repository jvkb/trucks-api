import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export enum TruckStatus {
  OUT_OF_SERVICE = "OUT_OF_SERVICE",
  LOADING = "LOADING",
  TO_JOB = "TO_JOB",
  AT_JOB = "AT_JOB",
  RETURNING = "RETURNING",
}

@Entity()
export class Truck {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @PrimaryGeneratedColumn("uuid")
  public id: string;

  @ApiProperty({ example: "TRK001" })
  @Column({ unique: true })
  public uniqueCode: string;

  @ApiProperty({ example: "Scania Truck" })
  @Column()
  public name: string;

  @ApiProperty({ enum: TruckStatus, example: TruckStatus.OUT_OF_SERVICE })
  @Column({ type: "text" })
  public status: TruckStatus;

  @ApiPropertyOptional({ example: "Main delivery truck for northern routes" })
  @Column({ type: "text", nullable: true })
  public description: string | null;

  @ApiProperty()
  @CreateDateColumn()
  public createdAt: Date;

  @ApiProperty()
  @UpdateDateColumn()
  public updatedAt: Date;
}
