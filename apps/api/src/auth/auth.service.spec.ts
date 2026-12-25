import { JwtService } from "@nestjs/jwt";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AuthService } from "./auth.service";

describe("AuthService registration", () => {
  const findUnique = jest.fn();
  const create = jest.fn();
  const service = new AuthService(
    { user: { findUnique, create } } as unknown as PrismaService,
    {} as JwtService,
  );
  const credentials = {
    email: "reader@example.test",
    password: "password123",
  };

  it("rejects an email that already has an account", async () => {
    findUnique.mockResolvedValue({ id: "reader" });

    await expect(service.register(credentials)).rejects.toMatchObject({
      code: "EMAIL_ALREADY_REGISTERED",
      status: 409,
    });
  });

  it("rejects the slower of two simultaneous registrations", async () => {
    findUnique.mockResolvedValue(null);
    create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
        code: "P2002",
        clientVersion: "test",
      }),
    );

    await expect(service.register(credentials)).rejects.toMatchObject({
      code: "EMAIL_ALREADY_REGISTERED",
      status: 409,
    });
  });
});
