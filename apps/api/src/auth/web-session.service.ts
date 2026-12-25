import { createHash, randomBytes } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { ApiProblem } from "../common/http-errors/api-problem";

export const webSessionHeader = "x-web-session";
const lifetimeMs = 7 * 24 * 60 * 60 * 1000;
const tokenFormat = /^[A-Za-z0-9_-]{43}$/;

function hash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function activeSession(token: string | undefined) {
  if (!token || !tokenFormat.test(token)) return null;
  return { tokenHash: hash(token), revokedAt: null, expiresAt: { gt: new Date() } };
}

@Injectable()
export class WebSessionService {
  constructor(private readonly prisma: PrismaService) {}

  async create(user: { id: string; email: string }) {
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + lifetimeMs);
    await this.prisma.webSession.create({
      data: { tokenHash: hash(token), userId: user.id, expiresAt },
    });
    return { token, expiresAt, user: { id: user.id, email: user.email } };
  }

  async reader(token: string | undefined) {
    const where = activeSession(token);
    if (!where) throw new ApiProblem("WEB_SESSION_ENDED");
    const session = await this.prisma.webSession.findUnique({
      where,
      select: { user: { select: { id: true, email: true } } },
    });
    if (!session) throw new ApiProblem("WEB_SESSION_ENDED");
    return session.user;
  }

  async revoke(token: string | undefined) {
    const where = activeSession(token);
    if (!where) return;
    await this.prisma.webSession.updateMany({
      where,
      data: { revokedAt: new Date() },
    });
  }
}
