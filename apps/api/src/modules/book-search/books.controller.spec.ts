import { HttpService } from "@nestjs/axios";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { throwError } from "rxjs";
import request from "supertest";
import { App } from "supertest/types";
import { ReaderAuthGuard } from "../../auth/reader-auth.guard";
import { PrismaService } from "../../prisma/prisma.service";
import { BookSearchModule } from "./book-search.module";

describe("BooksController", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [BookSearchModule],
    })
      .overrideProvider(HttpService)
      .useValue({
        get: () => throwError(() => new Error("Catalog unavailable")),
      })
      .overrideProvider(PrismaService)
      .useValue({})
      .overrideGuard(ReaderAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = module.createNestApplication({ logger: false });
    await app.init();
  });

  afterAll(() => app?.close());

  it("reports a bad gateway when the catalog is unavailable", async () => {
    await request(app.getHttpServer())
      .get("/books/search")
      .query({ q: "Солярис" })
      .expect(502);
  });
});
