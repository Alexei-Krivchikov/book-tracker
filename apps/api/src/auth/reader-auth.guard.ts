import { ExecutionContext, Injectable } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import type { Request } from "express";
import { WebSessionService, webSessionHeader } from "./web-session.service";

type ReaderRequest = Pick<Request, "get"> & {
  user?: { userId: string; email: string };
};

@Injectable()
export class ReaderAuthGuard extends AuthGuard("jwt") {
  constructor(private readonly sessions: WebSessionService) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<ReaderRequest>();
    const token = request.get(webSessionHeader);
    if (token === undefined) return super.canActivate(context);

    return this.sessions.reader(token).then((user) => {
      request.user = { userId: user.id, email: user.email };
      return true;
    });
  }
}
