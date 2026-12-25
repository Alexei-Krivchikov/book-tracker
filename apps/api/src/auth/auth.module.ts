import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { AuthService } from "./auth.service";
import { AuthController } from "./auth.controller";
import { JwtStrategy } from "./jwt.strategy";
import { PrismaModule } from "../prisma/prisma.module";
import { jwtConstants } from "./constants";
import { WebSessionController } from "./web-session.controller";
import { WebSessionModule } from "./web-session.module";

@Module({
  imports: [
    PassportModule,
    PrismaModule,
    WebSessionModule,
    JwtModule.register({
      secret: jwtConstants.secret,
      // signOptions: { expiresIn: "60s" }, // TODO: для тестов 60 сек
    }),
  ],
  providers: [AuthService, JwtStrategy],
  controllers: [AuthController, WebSessionController],
})
export class AuthModule {}
