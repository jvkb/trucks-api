import { Test, TestingModule } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { ConflictException, ForbiddenException, Logger, NotFoundException } from "@nestjs/common";
import { TrucksService } from "./trucks.service";
import { Truck, TruckStatus } from "./truck.entity";
import { PaginationService } from "../pagination/pagination.service";
import { Repository } from "typeorm";

const makeTruck = (overrides: Partial<Truck> = {}): Truck =>
  ({
    id: "uuid-1",
    name: "Scania Truck",
    uniqueCode: "TRK01",
    status: TruckStatus.OUT_OF_SERVICE,
    description: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }) as Truck;

describe("TrucksService", () => {
  let service: TrucksService;
  let repository: jest.Mocked<Repository<Truck>>;
  let paginationService: jest.Mocked<PaginationService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrucksService,
        {
          provide: getRepositoryToken(Truck),
          useValue: {
            exists: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
            findOneBy: jest.fn(),
            remove: jest.fn(),
          },
        },
        {
          provide: PaginationService,
          useValue: { paginate: jest.fn() },
        },
      ],
    }).compile();

    service = module.get(TrucksService);
    repository = module.get(getRepositoryToken(Truck));
    paginationService = module.get(PaginationService);

    jest.spyOn(Logger.prototype, "log").mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, "warn").mockImplementation(() => undefined);
  });

  afterEach(() => jest.clearAllMocks());

  describe("createOneTruck", () => {
    it("creates and returns a truck with the default OUT_OF_SERVICE status", async () => {
      const truck = makeTruck();
      repository.exists.mockResolvedValue(false);
      repository.create.mockReturnValue(truck);
      repository.save.mockResolvedValue(truck);

      const result = await service.createOneTruck({ name: "Scania Truck", uniqueCode: "TRK01" });

      expect(repository.exists).toHaveBeenCalledWith({ where: { uniqueCode: "TRK01" } });
      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ status: TruckStatus.OUT_OF_SERVICE }));
      expect(result).toEqual(truck);
    });

    it("creates a truck with an explicit status when provided", async () => {
      const truck = makeTruck({ status: TruckStatus.LOADING });
      repository.exists.mockResolvedValue(false);
      repository.create.mockReturnValue(truck);
      repository.save.mockResolvedValue(truck);

      await service.createOneTruck({ name: "Scania Truck", uniqueCode: "TRK01", status: TruckStatus.LOADING });

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ status: TruckStatus.LOADING }));
    });

    it("throws ConflictException when the uniqueCode is already taken", async () => {
      repository.exists.mockResolvedValue(true);

      await expect(service.createOneTruck({ name: "Scania Truck", uniqueCode: "TRK01" })).rejects.toThrow(ConflictException);
      expect(repository.save).not.toHaveBeenCalled();
    });
  });

  describe("getOneTruckById", () => {
    it("returns the truck when it exists", async () => {
      const truck = makeTruck();
      repository.findOneBy.mockResolvedValue(truck);

      const result = await service.getOneTruckById("uuid-1");

      expect(repository.findOneBy).toHaveBeenCalledWith({ id: "uuid-1" });
      expect(result).toEqual(truck);
    });

    it("throws NotFoundException when the truck does not exist", async () => {
      repository.findOneBy.mockResolvedValue(null);

      await expect(service.getOneTruckById("uuid-missing")).rejects.toThrow(NotFoundException);
    });
  });

  // ─── updateTruckById ───────────────────────────────────────────────────────

  describe("updateTruckById", () => {
    it("updates name and description without touching status or uniqueCode", async () => {
      const truck = makeTruck();
      repository.findOneBy.mockResolvedValue(truck);
      repository.save.mockResolvedValue({ ...truck, name: "New Name", description: "Desc" });

      const result = await service.updateTruckById("uuid-1", { name: "New Name", description: "Desc" });

      expect(repository.save).toHaveBeenCalled();
      expect(result.name).toBe("New Name");
    });

    it("throws NotFoundException when the truck does not exist", async () => {
      repository.findOneBy.mockResolvedValue(null);

      await expect(service.updateTruckById("uuid-missing", { name: "X" })).rejects.toThrow(NotFoundException);
    });

    it("updates uniqueCode when it is not taken by another truck", async () => {
      const truck = makeTruck();
      repository.findOneBy.mockResolvedValue(truck);
      repository.exists.mockResolvedValue(false);
      repository.save.mockResolvedValue({ ...truck, uniqueCode: "TRK99" });

      const result = await service.updateTruckById("uuid-1", { uniqueCode: "TRK99" });

      expect(result.uniqueCode).toBe("TRK99");
    });

    it("throws ConflictException when the new uniqueCode belongs to another truck", async () => {
      const truck = makeTruck();
      repository.findOneBy.mockResolvedValue(truck);
      repository.exists.mockResolvedValue(true);

      await expect(service.updateTruckById("uuid-1", { uniqueCode: "TRK99" })).rejects.toThrow(ConflictException);
    });

    describe("status transitions", () => {
      const validTransitions: [TruckStatus, TruckStatus][] = [
        [TruckStatus.OUT_OF_SERVICE, TruckStatus.LOADING],
        [TruckStatus.OUT_OF_SERVICE, TruckStatus.TO_JOB],
        [TruckStatus.OUT_OF_SERVICE, TruckStatus.AT_JOB],
        [TruckStatus.OUT_OF_SERVICE, TruckStatus.RETURNING],
        [TruckStatus.LOADING, TruckStatus.OUT_OF_SERVICE],
        [TruckStatus.LOADING, TruckStatus.TO_JOB],
        [TruckStatus.TO_JOB, TruckStatus.OUT_OF_SERVICE],
        [TruckStatus.TO_JOB, TruckStatus.AT_JOB],
        [TruckStatus.AT_JOB, TruckStatus.OUT_OF_SERVICE],
        [TruckStatus.AT_JOB, TruckStatus.RETURNING],
        [TruckStatus.RETURNING, TruckStatus.OUT_OF_SERVICE],
        [TruckStatus.RETURNING, TruckStatus.LOADING],
      ];

      it.each(validTransitions)("%s → %s is allowed", async (from, to) => {
        const truck = makeTruck({ status: from });
        const updated = makeTruck({ status: to });
        repository.findOneBy.mockResolvedValue(truck);
        repository.save.mockResolvedValue(updated);

        await expect(service.updateTruckById("uuid-1", { status: to })).resolves.not.toThrow();
      });

      const invalidTransitions: [TruckStatus, TruckStatus][] = [
        [TruckStatus.LOADING, TruckStatus.AT_JOB],
        [TruckStatus.LOADING, TruckStatus.RETURNING],
        [TruckStatus.TO_JOB, TruckStatus.LOADING],
        [TruckStatus.TO_JOB, TruckStatus.RETURNING],
        [TruckStatus.AT_JOB, TruckStatus.LOADING],
        [TruckStatus.AT_JOB, TruckStatus.TO_JOB],
        [TruckStatus.RETURNING, TruckStatus.TO_JOB],
        [TruckStatus.RETURNING, TruckStatus.AT_JOB],
      ];

      it.each(invalidTransitions)("%s → %s throws ForbiddenException", async (from, to) => {
        const truck = makeTruck({ status: from });
        repository.findOneBy.mockResolvedValue(truck);

        await expect(service.updateTruckById("uuid-1", { status: to })).rejects.toThrow(ForbiddenException);
        expect(repository.save).not.toHaveBeenCalled();
      });
    });
  });

  describe("getManyTrucks", () => {
    const paginatedResult = {
      data: [makeTruck()],
      pagination: { page: 1, itemsPerPage: 25, numberOfPages: 1, totalNumberOfItems: 1 },
    };

    it("calls paginate with default page and itemsPerPage when no options given", async () => {
      paginationService.paginate.mockResolvedValue(paginatedResult);

      await service.getManyTrucks();

      expect(paginationService.paginate).toHaveBeenCalledWith(repository, { page: 1, itemsPerPage: 25 }, expect.any(Object));
    });

    it("passes pagination options through", async () => {
      paginationService.paginate.mockResolvedValue(paginatedResult);

      await service.getManyTrucks({ pagination: { page: 3, itemsPerPage: 10 }, sort: {} });

      expect(paginationService.paginate).toHaveBeenCalledWith(repository, { page: 3, itemsPerPage: 10 }, expect.any(Object));
    });

    it("includes a LIKE clause when a name filter is provided", async () => {
      paginationService.paginate.mockResolvedValue(paginatedResult);

      await service.getManyTrucks({ filters: { name: "Scania" }, sort: {} });

      expect(paginationService.paginate).toHaveBeenCalledWith(
        repository,
        expect.any(Object),
        expect.objectContaining({
          where: expect.objectContaining({ name: expect.anything() }),
        }),
      );
    });

    it("includes a LIKE clause when a uniqueCode filter is provided", async () => {
      paginationService.paginate.mockResolvedValue(paginatedResult);

      await service.getManyTrucks({ filters: { uniqueCode: "TRK" }, sort: {} });

      expect(paginationService.paginate).toHaveBeenCalledWith(
        repository,
        expect.any(Object),
        expect.objectContaining({
          where: expect.objectContaining({ uniqueCode: expect.anything() }),
        }),
      );
    });

    it("passes an exact status match when a status filter is provided", async () => {
      paginationService.paginate.mockResolvedValue(paginatedResult);

      await service.getManyTrucks({ filters: { status: TruckStatus.LOADING }, sort: {} });

      expect(paginationService.paginate).toHaveBeenCalledWith(
        repository,
        expect.any(Object),
        expect.objectContaining({
          where: expect.objectContaining({ status: TruckStatus.LOADING }),
        }),
      );
    });

    it("returns the paginated result from the pagination service", async () => {
      paginationService.paginate.mockResolvedValue(paginatedResult);

      const result = await service.getManyTrucks();

      expect(result).toEqual(paginatedResult);
    });
  });

  describe("removeTruckById", () => {
    it("removes and returns the truck", async () => {
      const truck = makeTruck();
      repository.findOneBy.mockResolvedValue(truck);
      repository.remove.mockResolvedValue(truck);

      const result = await service.removeTruckById("uuid-1");

      expect(repository.remove).toHaveBeenCalledWith(truck);
      expect(result).toEqual(truck);
    });

    it("throws NotFoundException when the truck does not exist", async () => {
      repository.findOneBy.mockResolvedValue(null);

      await expect(service.removeTruckById("uuid-missing")).rejects.toThrow(NotFoundException);
      expect(repository.remove).not.toHaveBeenCalled();
    });
  });
});
