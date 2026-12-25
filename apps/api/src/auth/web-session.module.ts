import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { WebSessionService } from "./web-session.service";

@Module({
  imports: [PrismaModule],
  providers: [WebSessionService],
  exports: [WebSessionService],
})
export class WebSessionModule {}
