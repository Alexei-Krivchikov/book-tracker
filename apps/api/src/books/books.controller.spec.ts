import { HttpService } from "@nestjs/axios";
import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { throwError } from "rxjs";
import request from "supertest";
import { App } from "supertest/types";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PrismaService } from "../prisma/prisma.service";
import { BooksController } from "./books.controller";
import { BooksService } from "./books.service";
import {
  CATALOG_TIMEOUTS,
  DEFAULT_CATALOG_TIMEOUTS,
} from "./catalog/catalog-timeouts";
import { GoogleBooksCatalog } from "./catalog/google-books.catalog";
import { OpenLibraryCatalog } from "./catalog/open-library.catalog";

describe("BooksController", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [BooksController],
      providers: [
        BooksService,
        GoogleBooksCatalog,
        OpenLibraryCatalog,
        {
          provide: CATALOG_TIMEOUTS,
          useValue: DEFAULT_CATALOG_TIMEOUTS,
        },
        {
          provide: HttpService,
          useValue: {
            get: () => throwError(() => new Error("Catalog unavailable")),
          },
        },
        { provide: PrismaService, useValue: {} },
      ],
    })
      .overrideGuard(JwtAuthGuard)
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
