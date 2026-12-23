import {
  ExecutionContext,
  INestApplication,
  ValidationPipe,
} from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { App } from "supertest/types";
import { JwtAuthGuard } from "../../auth/jwt-auth.guard";
import { PrismaService } from "../../prisma/prisma.service";
import { UserBooksController } from "./user-books.controller";
import { UserBooksService } from "./user-books.service";

describe("UserBooksController", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [UserBooksController],
      providers: [
        UserBooksService,
        {
          provide: PrismaService,
          useValue: {
            userBook: {
              findFirst: jest.fn().mockResolvedValue(null),
              create: jest.fn(
                ({ data }: { data: { rating?: number | null } }) =>
                  Promise.resolve({ id: "new-book", ...data }),
              ),
              findMany: jest.fn().mockResolvedValue([
                {
                  id: "saved-book",
                  title: "Солярис",
                  status: "completed",
                  rating: 8,
                },
              ]),
            },
          },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate(context: ExecutionContext) {
          const request = context
            .switchToHttp()
            .getRequest<{ user?: { userId: string } }>();
          request.user = { userId: "reader" };
          return true;
        },
      })
      .compile();

    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(() => app?.close());

  it("returns a saved legacy rating unchanged", async () => {
    await request(app.getHttpServer())
      .get("/user-books")
      .expect(200, [
        { id: "saved-book", title: "Солярис", status: "completed", rating: 8 },
      ]);
  });

  const newBook = {
    externalId: "google-volume",
    title: "Солярис",
    authors: ["Станислав Лем"],
    status: "planned",
  };

  it.each([1, 5, null])("accepts a new book with rating %s", async (rating) => {
    await request(app.getHttpServer())
      .post("/user-books")
      .send({ ...newBook, rating })
      .expect(201, { id: "new-book", ...newBook, rating, userId: "reader" });
  });

  it("rejects a rating above five stars when adding a book", async () => {
    await request(app.getHttpServer())
      .post("/user-books")
      .send({ ...newBook, rating: 6 })
      .expect(400);
  });

  it("rejects a rating above five stars", async () => {
    await request(app.getHttpServer())
      .patch("/user-books/saved-book")
      .send({ rating: 6 })
      .expect(400);
  });
});
