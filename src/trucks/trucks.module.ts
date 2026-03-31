import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { TrucksService } from "./trucks.service";
import { TrucksController } from "./trucks.controller";
import { Truck } from "./truck.entity";
import { PaginationModule } from "../pagination/pagination.module";

@Module({
  imports: [TypeOrmModule.forFeature([Truck]), PaginationModule],
  providers: [TrucksService],
  controllers: [TrucksController],
})
export class TrucksModule {}
