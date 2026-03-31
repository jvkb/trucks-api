import { Test, TestingModule } from "@nestjs/testing";
import { TrucksController } from "./trucks.controller";
import { TrucksService } from "./trucks.service";
import { Truck, TruckStatus } from "./truck.entity";
import { GetManyTrucksQueryDTO } from "./dto/get-many-trucks-query.dto";
import { CreateTruckDTO } from "./dto/create-truck.dto";
import { UpdateTruckDTO } from "./dto/update-truck.dto";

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

const makePaginatedResult = (trucks: Truck[] = [makeTruck()]) => ({
  data: trucks,
  pagination: { page: 1, itemsPerPage: 25, numberOfPages: 1, totalNumberOfItems: trucks.length },
});

describe("TrucksController", () => {
  let controller: TrucksController;
  let service: jest.Mocked<TrucksService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TrucksController],
      providers: [
        {
          provide: TrucksService,
          useValue: {
            getManyTrucks: jest.fn(),
            getOneTruckById: jest.fn(),
            createOneTruck: jest.fn(),
            updateTruckById: jest.fn(),
            removeTruckById: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get(TrucksController);
    service = module.get(TrucksService);
  });

  afterEach(() => jest.clearAllMocks());

  describe("getMany", () => {
    it("maps query params to service options and returns the paginated result", async () => {
      const paginated = makePaginatedResult();
      service.getManyTrucks.mockResolvedValue(paginated);

      const query: GetManyTrucksQueryDTO = {
        page: 2,
        itemsPerPage: 10,
        name: "Scania",
        uniqueCode: "TRK",
        status: TruckStatus.LOADING,
        sortBy: "name",
        sortOrder: "DESC",
      };

      const result = await controller.getMany(query);

      expect(service.getManyTrucks).toHaveBeenCalledWith({
        pagination: { page: 2, itemsPerPage: 10 },
        filters: { name: "Scania", uniqueCode: "TRK", status: TruckStatus.LOADING },
        sort: { sortBy: "name", sortOrder: "DESC" },
      });
      expect(result).toEqual(paginated);
    });
  });

  describe("getOneById", () => {
    it("returns { data: truck } for the given id", async () => {
      const truck = makeTruck();
      service.getOneTruckById.mockResolvedValue(truck);

      const result = await controller.getOneById("uuid-1");

      expect(service.getOneTruckById).toHaveBeenCalledWith("uuid-1");
      expect(result).toEqual({ data: truck });
    });
  });

  describe("createOne", () => {
    it("passes the body to the service and returns { data: truck }", async () => {
      const truck = makeTruck();
      service.createOneTruck.mockResolvedValue(truck);

      const body: CreateTruckDTO = { name: "Scania Truck", uniqueCode: "TRK01" };
      const result = await controller.createOne(body);

      expect(service.createOneTruck).toHaveBeenCalledWith(body);
      expect(result).toEqual({ data: truck });
    });
  });

  describe("updateOneById", () => {
    it("passes id and body to the service and returns { data: truck }", async () => {
      const updated = makeTruck({ name: "Updated Truck" });
      service.updateTruckById.mockResolvedValue(updated);

      const body: UpdateTruckDTO = { name: "Updated Truck" };
      const result = await controller.updateOneById("uuid-1", body);

      expect(service.updateTruckById).toHaveBeenCalledWith("uuid-1", body);
      expect(result).toEqual({ data: updated });
    });
  });

  describe("deleteOneById", () => {
    it("calls the service with the id and returns { data: truck }", async () => {
      const truck = makeTruck();
      service.removeTruckById.mockResolvedValue(truck);

      const result = await controller.deleteOneById("uuid-1");

      expect(service.removeTruckById).toHaveBeenCalledWith("uuid-1");
      expect(result).toEqual({ data: truck });
    });
  });
});
