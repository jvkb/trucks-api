import { ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Truck, TruckStatus } from "./truck.entity";
import { Like, Not, Repository } from "typeorm";
import { CreateTruckPayload, GetManyTrucksOptions, UpdateTruckPayload } from "./trucks.service.types";
import { PaginationService } from "../pagination/pagination.service";
import { PaginatedResult } from "../pagination/pagination.types";

@Injectable()
export class TrucksService {
  private readonly logger = new Logger(TrucksService.name);

  constructor(
    @InjectRepository(Truck)
    private readonly repository: Repository<Truck>,
    private readonly paginationService: PaginationService,
  ) {}

  public async createOneTruck(payload: CreateTruckPayload) {
    this.logger.log(`[trucksService@createOne] Starting to create truck with code: ${payload.uniqueCode}`);

    const uniqueCodeTaken = await this.repository.exists({
      where: { uniqueCode: payload.uniqueCode },
    });

    if (uniqueCodeTaken) {
      this.logger.warn(`[trucksService@createOne] Cannot create new truck with code: ${payload.uniqueCode} - it's already taken`);
      throw new ConflictException(`Code: ${payload.uniqueCode} is already taken`);
    }

    const entity = this.repository.create({
      name: payload.name,
      uniqueCode: payload.uniqueCode,
      status: payload.status ?? TruckStatus.OUT_OF_SERVICE,
      description: payload.description,
    });

    const truck = await this.repository.save(entity);

    this.logger.log(`[trucksService@createOne] New truck with id: ${truck.id} has been created (code: ${truck.uniqueCode})`);
    return truck;
  }

  public async getOneTruckById(id: string): Promise<Truck> {
    const truck = await this.repository.findOneBy({ id });

    if (!truck) {
      this.logger.warn(`[trucksService@getOneTruckById] Truck with id: ${id} doesn't exist`);
      throw new NotFoundException(`Could not find truck with id ${id}`);
    }

    return truck;
  }

  private getNextAllowedStatusesForTruck(truck: Truck): TruckStatus[] {
    switch (truck.status) {
      case TruckStatus.OUT_OF_SERVICE: {
        return [TruckStatus.OUT_OF_SERVICE, TruckStatus.AT_JOB, TruckStatus.TO_JOB, TruckStatus.LOADING, TruckStatus.RETURNING];
      }
      case TruckStatus.LOADING: {
        return [TruckStatus.OUT_OF_SERVICE, TruckStatus.TO_JOB];
      }
      case TruckStatus.TO_JOB: {
        return [TruckStatus.OUT_OF_SERVICE, TruckStatus.AT_JOB];
      }
      case TruckStatus.AT_JOB: {
        return [TruckStatus.OUT_OF_SERVICE, TruckStatus.RETURNING];
      }
      case TruckStatus.RETURNING: {
        return [TruckStatus.OUT_OF_SERVICE, TruckStatus.LOADING];
      }
      default: {
        const _exhaustive: never = truck.status;
        throw new Error(`Unhandled truck status: ${String(_exhaustive)}`);
      }
    }
  }

  public async updateTruckById(id: string, payload: UpdateTruckPayload) {
    let truck = await this.getOneTruckById(id);

    if (typeof payload.status !== "undefined" && payload.status !== truck.status) {
      const statuses = this.getNextAllowedStatusesForTruck(truck);
      const isAllowed = statuses.some((status) => status === payload.status);

      if (!isAllowed) {
        this.logger.warn(
          `[trucksService@updateTruckById] Truck with id: ${truck.id} cannot change status to: ${payload.status}. Current status is: ${truck.status} - transition not allowed`,
        );
        throw new ForbiddenException(
          `Cannot change truck (id: ${truck.id}) status from: ${truck.status} to: ${payload.status} - transition not allowed`,
        );
      }

      truck.status = payload.status;
    }

    if (typeof payload.uniqueCode === "string" && payload.uniqueCode.length > 0) {
      const uniqueCodeTaken = await this.repository.exists({
        where: {
          uniqueCode: payload.uniqueCode,
          id: Not(truck.id),
        },
      });

      if (uniqueCodeTaken) {
        this.logger.warn(
          `[trucksService@updateTruckById] Truck with id: ${truck.id} is not allowed to change it's unique code to: ${payload.uniqueCode} - it's already taken by another truck.`,
        );
        throw new ConflictException(`Cannot change truck unique code to: ${payload.uniqueCode} it's already taken`);
      }

      truck.uniqueCode = payload.uniqueCode;
    }

    truck.name = payload.name ?? truck.name;
    truck.description = typeof payload.description !== "undefined" ? payload.description : truck.description;

    truck = await this.repository.save(truck);
    this.logger.log(`[trucksService@updateTruckById] Truck with id: ${truck.id} has been updated`);
    return truck;
  }

  public async getManyTrucks(options?: GetManyTrucksOptions): Promise<PaginatedResult<Truck>> {
    const page = options?.pagination?.page ?? 1;
    const itemsPerPage = options?.pagination?.itemsPerPage ?? 25;
    const sortBy = options?.sort?.sortBy ?? "name";
    const sortOrder = options?.sort?.sortOrder ?? "ASC";

    return this.paginationService.paginate<Truck>(
      this.repository,
      { page, itemsPerPage },
      {
        where: {
          ...(options?.filters?.status && { status: options.filters.status }),
          ...(options?.filters?.name && {
            name: Like(`%${options.filters.name}%`),
          }),
          ...(options?.filters?.uniqueCode && {
            uniqueCode: Like(`%${options.filters.uniqueCode}%`),
          }),
        },
        order: { [sortBy]: sortOrder },
      },
    );
  }

  public async removeTruckById(id: string) {
    const truck = await this.getOneTruckById(id);
    return await this.repository.remove(truck);
  }
}
