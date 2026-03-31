process.env.DB_PATH = ":memory:";

import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication } from "@nestjs/common";
import { App } from "supertest/types";
import { AppModule } from "./../src/app.module";

describe("App bootstrap (e2e)", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it("app initialises without errors", () => {
    expect(app).toBeDefined();
  });

  afterAll(async () => {
    await app.close();
  });
});
