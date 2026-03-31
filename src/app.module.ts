import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TrucksModule } from "./trucks/trucks.module";
import { Truck } from "./trucks/truck.entity";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: "better-sqlite3",
        database: config.get<string>("DB_PATH", "trucks.db"),
        entities: [Truck],
        synchronize: true,
      }),
    }),
    TrucksModule,
  ],
})
export class AppModule {}
