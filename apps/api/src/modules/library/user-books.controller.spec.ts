import { ExecutionContext, INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Prisma } from "@prisma/client";
import request from "supertest";
import { App } from "supertest/types";
import { ReaderAuthGuard } from "../../auth/reader-auth.guard";
import { PrismaService } from "../../prisma/prisma.service";
import { configureHttpErrors } from "../../common/http-errors/configure-http-errors";
import { UserBooksController } from "./user-books.controller";
import { UserBooksService } from "./user-books.service";

describe("UserBooksController", () => {
  let app: INestApplication<App>;
  const findFirst = jest.fn().mockResolvedValue(null);
  const create = jest.fn(({ data }: { data: { rating?: number | null } }) =>
    Promise.resolve({ id: "new-book", ...data }),
  );

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [UserBooksController],
      providers: [
        UserBooksService,
        {
          provide: PrismaService,
          useValue: {
            userBook: {
              findFirst,
              create,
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
      .overrideGuard(ReaderAuthGuard)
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
    configureHttpErrors(app);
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

  it("returns Problem Details with a conflict code for a duplicate book", async () => {
    findFirst.mockResolvedValueOnce({ id: "saved-book" });

    const response = await request(app.getHttpServer())
      .post("/user-books")
      .send(newBook)
      .expect(409)
      .expect("Content-Type", /application\/problem\+json/);

    const { requestId, ...problem } = response.body as Record<string, unknown>;
    expect(requestId).toEqual(expect.any(String));
    expect(problem).toEqual({
      type: "/problems/book-already-added",
      title: "Book already added",
      status: 409,
      code: "BOOK_ALREADY_ADDED",
    });
  });

  it("returns the same conflict when another request saved the book first", async () => {
    create.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
        code: "P2002",
        clientVersion: "test",
      }),
    );

    const response = await request(app.getHttpServer())
      .post("/user-books")
      .send(newBook)
      .expect(409);

    expect(response.body).toMatchObject({
      status: 409,
      code: "BOOK_ALREADY_ADDED",
    });
  });

  it("rejects a rating above five stars when adding a book", async () => {
    await request(app.getHttpServer())
      .post("/user-books")
      .send({ ...newBook, rating: 6 })
      .expect(400);
  });

  it("rejects a rating above five stars", async () => {
    const response = await request(app.getHttpServer())
      .patch("/user-books/saved-book")
      .send({ rating: 6 })
      .expect(400)
      .expect("Content-Type", /application\/problem\+json/);

    const { requestId, ...problem } = response.body as Record<string, unknown>;
    expect(requestId).toEqual(expect.any(String));
    expect(problem).toEqual({
      type: "/problems/validation-failed",
      title: "Invalid request",
      status: 400,
      code: "VALIDATION_FAILED",
      errors: [{ field: "rating", code: "OUT_OF_RANGE" }],
    });
  });
});
