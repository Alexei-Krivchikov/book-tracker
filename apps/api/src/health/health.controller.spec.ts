import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { App } from "supertest/types";
import { PrismaService } from "../prisma/prisma.service";
import { HealthController } from "./health.controller";

describe("HealthController", () => {
  let app: INestApplication<App>;
  const query = jest.fn();

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: PrismaService, useValue: { $queryRaw: query } }],
    }).compile();

    app = module.createNestApplication({ logger: false });
    await app.init();
  });

  afterAll(() => app?.close());

  it("reports a healthy API when the database responds", async () => {
    query.mockResolvedValue([{ "?column?": 1 }]);

    await request(app.getHttpServer())
      .get("/health")
      .expect(200)
      .expect(({ body }: { body: { timestamp: string } }) => {
        expect(body).toMatchObject({ status: "ok", db: "connected" });
        expect(new Date(body.timestamp).toISOString()).toBe(body.timestamp);
      });
  });

  it("returns an error when the database is unavailable", async () => {
    query.mockRejectedValue(new Error("Database unavailable"));

    await request(app.getHttpServer()).get("/health").expect(500);
  });
});
