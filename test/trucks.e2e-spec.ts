import { randomUUID } from "node:crypto";
// Must be set before AppModule is compiled so ConfigService picks up :memory:
process.env.DB_PATH = ":memory:";

import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import request from "supertest";
import { Repository } from "typeorm";
import { App } from "supertest/types";
import { AppModule } from "../src/app.module";
import { HttpExceptionFilter } from "../src/common/filters/http-exception.filter";
import { ResponseInterceptor } from "../src/common/interceptors/response.interceptor";
import { Truck, TruckStatus } from "../src/trucks/truck.entity";

describe("Trucks (e2e)", () => {
  let app: INestApplication<App>;
  let repository: Repository<Truck>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix("api");
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new ResponseInterceptor());
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));

    await app.init();

    repository = moduleFixture.get<Repository<Truck>>(getRepositoryToken(Truck));
  });

  afterEach(async () => {
    await repository.clear();
  });

  afterAll(async () => {
    await app.close();
  });

  const createTruck = (overrides: Record<string, unknown> = {}) =>
    request(app.getHttpServer())
      .post("/api/trucks")
      .send({ name: "Scania Truck", uniqueCode: "TRK01", ...overrides });

  describe("POST /api/trucks", () => {
    it("201 — creates a truck and wraps it in { success, data }", async () => {
      const res = await createTruck();

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toMatchObject({
        name: "Scania Truck",
        uniqueCode: "TRK01",
        status: TruckStatus.OUT_OF_SERVICE,
      });
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.createdAt).toBeDefined();
    });

    it("201 — accepts an explicit status", async () => {
      const res = await createTruck({ status: TruckStatus.LOADING });

      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe(TruckStatus.LOADING);
    });

    it("409 — returns { success: false, error } when uniqueCode is already taken", async () => {
      await createTruck();
      const res = await createTruck();

      expect(res.status).toBe(409);
      expect(res.body).toMatchObject({ success: false, error: expect.any(String) });
    });

    it("400 — returns validation error when name is missing", async () => {
      const res = await request(app.getHttpServer()).post("/api/trucks").send({ uniqueCode: "TRK01" });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ success: false, error: expect.any(String) });
    });

    it("400 — returns validation error when uniqueCode is not alphanumeric", async () => {
      const res = await createTruck({ uniqueCode: "TRK-01" });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("400 — returns validation error when name is too short", async () => {
      const res = await createTruck({ name: "A" });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("400 — returns validation error when status is not a valid enum value", async () => {
      const res = await createTruck({ status: "FLYING" });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe("GET /api/trucks", () => {
    it("200 — returns { success, data: [], pagination } for an empty database", async () => {
      const res = await request(app.getHttpServer()).get("/api/trucks");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toEqual([]);
      expect(res.body.pagination).toMatchObject({
        page: 1,
        itemsPerPage: 25,
        numberOfPages: 0,
        totalNumberOfItems: 0,
      });
    });

    it("200 — returns created trucks in the list", async () => {
      await createTruck();
      const res = await request(app.getHttpServer()).get("/api/trucks");

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.pagination.totalNumberOfItems).toBe(1);
    });

    it("200 — filters trucks by partial name", async () => {
      await createTruck({ name: "Scania Truck", uniqueCode: "TRK01" });
      await createTruck({ name: "Volvo Truck", uniqueCode: "TRK02" });

      const res = await request(app.getHttpServer()).get("/api/trucks?name=Scania");

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].name).toBe("Scania Truck");
    });

    it("200 — filters trucks by partial uniqueCode", async () => {
      await createTruck({ name: "Scania Truck", uniqueCode: "ABC01" });
      await createTruck({ name: "Volvo Truck", uniqueCode: "XYZ01" });

      const res = await request(app.getHttpServer()).get("/api/trucks?uniqueCode=ABC");

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].uniqueCode).toBe("ABC01");
    });

    it("200 — filters trucks by exact status", async () => {
      await createTruck({ uniqueCode: "TRK01", status: TruckStatus.LOADING });
      await createTruck({ uniqueCode: "TRK02", status: TruckStatus.OUT_OF_SERVICE });

      const res = await request(app.getHttpServer()).get(`/api/trucks?status=${TruckStatus.LOADING}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].status).toBe(TruckStatus.LOADING);
    });

    it("200 — respects pagination params", async () => {
      await createTruck({ uniqueCode: "TRK01" });
      await createTruck({ uniqueCode: "TRK02" });
      await createTruck({ uniqueCode: "TRK03" });

      const res = await request(app.getHttpServer()).get("/api/trucks?page=1&itemsPerPage=2");

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.pagination).toMatchObject({
        page: 1,
        itemsPerPage: 2,
        numberOfPages: 2,
        totalNumberOfItems: 3,
      });
    });

    it("200 — sorts trucks by name ascending by default", async () => {
      await createTruck({ name: "Zebra Truck", uniqueCode: "TRK01" });
      await createTruck({ name: "Alpha Truck", uniqueCode: "TRK02" });

      const res = await request(app.getHttpServer()).get("/api/trucks");

      expect(res.status).toBe(200);
      expect(res.body.data[0].name).toBe("Alpha Truck");
      expect(res.body.data[1].name).toBe("Zebra Truck");
    });

    it("200 — sorts trucks by name descending when sortOrder=DESC", async () => {
      await createTruck({ name: "Alpha Truck", uniqueCode: "TRK01" });
      await createTruck({ name: "Zebra Truck", uniqueCode: "TRK02" });

      const res = await request(app.getHttpServer()).get("/api/trucks?sortOrder=DESC");

      expect(res.status).toBe(200);
      expect(res.body.data[0].name).toBe("Zebra Truck");
    });

    it("400 — rejects itemsPerPage above 100", async () => {
      const res = await request(app.getHttpServer()).get("/api/trucks?itemsPerPage=200");

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe("GET /api/trucks/:id", () => {
    it("200 — returns { success, data: truck } for an existing id", async () => {
      const created = (await createTruck()).body.data as Truck;

      const res = await request(app.getHttpServer()).get(`/api/trucks/${created.id}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(created.id);
    });

    it("404 — returns { success: false, error } for a non-existent id", async () => {
      const nonExistingUUID = randomUUID();
      const res = await request(app.getHttpServer()).get(`/api/trucks/${nonExistingUUID}`);

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ success: false, error: expect.any(String) });
    });
  });

  describe("PATCH /api/trucks/:id", () => {
    it("200 — updates name and description", async () => {
      const created = (await createTruck()).body.data as Truck;

      const res = await request(app.getHttpServer())
        .patch(`/api/trucks/${created.id}`)
        .send({ name: "Updated Truck", description: "New description" });

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe("Updated Truck");
      expect(res.body.data.description).toBe("New description");
    });

    it("404 — returns { success: false, error } for a non-existent id", async () => {
      const nonExistingUUID = randomUUID();
      const res = await request(app.getHttpServer()).patch(`/api/trucks/${nonExistingUUID}`).send({ name: "X Truck" });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it("409 — returns conflict when the new uniqueCode is taken by another truck", async () => {
      await createTruck({ uniqueCode: "TRK01" });
      const second = (await createTruck({ uniqueCode: "TRK02" })).body.data as Truck;

      const res = await request(app.getHttpServer()).patch(`/api/trucks/${second.id}`).send({ uniqueCode: "TRK01" });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    describe("status transitions", () => {
      it("200 — OUT_OF_SERVICE → LOADING is allowed", async () => {
        const truck = (await createTruck()).body.data as Truck;

        const res = await request(app.getHttpServer()).patch(`/api/trucks/${truck.id}`).send({ status: TruckStatus.LOADING });

        expect(res.status).toBe(200);
        expect(res.body.data.status).toBe(TruckStatus.LOADING);
      });

      it("200 — follows the full happy-path chain: LOADING → TO_JOB → AT_JOB → RETURNING → LOADING", async () => {
        const truck = (await createTruck()).body.data as Truck;
        const id = truck.id;
        const patch = (status: TruckStatus) => request(app.getHttpServer()).patch(`/api/trucks/${id}`).send({ status });

        await patch(TruckStatus.LOADING);
        await patch(TruckStatus.TO_JOB);
        await patch(TruckStatus.AT_JOB);
        await patch(TruckStatus.RETURNING);
        const res = await patch(TruckStatus.LOADING);

        expect(res.status).toBe(200);
        expect(res.body.data.status).toBe(TruckStatus.LOADING);
      });

      it("403 — LOADING → AT_JOB is not allowed", async () => {
        const truck = (await createTruck({ status: TruckStatus.LOADING })).body.data as Truck;

        const res = await request(app.getHttpServer()).patch(`/api/trucks/${truck.id}`).send({ status: TruckStatus.AT_JOB });

        expect(res.status).toBe(403);
        expect(res.body).toMatchObject({ success: false, error: expect.any(String) });
      });

      it("403 — RETURNING → AT_JOB is not allowed", async () => {
        const truck = (await createTruck()).body.data as Truck;
        const id = truck.id;
        const patch = (status: TruckStatus) => request(app.getHttpServer()).patch(`/api/trucks/${id}`).send({ status });

        await patch(TruckStatus.LOADING);
        await patch(TruckStatus.TO_JOB);
        await patch(TruckStatus.AT_JOB);
        await patch(TruckStatus.RETURNING);

        const res = await patch(TruckStatus.AT_JOB);

        expect(res.status).toBe(403);
        expect(res.body.success).toBe(false);
      });
    });
  });

  describe("DELETE /api/trucks/:id", () => {
    it("200 — deletes the truck and returns { success, data: truck }", async () => {
      const created = (await createTruck()).body.data as Truck;

      const res = await request(app.getHttpServer()).delete(`/api/trucks/${created.id}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
    });

    it("removes the truck from the database", async () => {
      const created = (await createTruck()).body.data as Truck;

      await request(app.getHttpServer()).delete(`/api/trucks/${created.id}`);
      const res = await request(app.getHttpServer()).get(`/api/trucks/${created.id}`);

      expect(res.status).toBe(404);
    });

    it("404 — returns { success: false, error } for a non-existent id", async () => {
      const nonExistingUUID = randomUUID();
      const res = await request(app.getHttpServer()).delete(`/api/trucks/${nonExistingUUID}`);

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ success: false, error: expect.any(String) });
    });
  });
});
