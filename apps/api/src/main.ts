import "dotenv/config";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { ValidationPipe } from "@nestjs/common";
import cookieParser from "cookie-parser";
import { SwaggerModule } from "@nestjs/swagger";
import { createOpenApiDocument } from "./openapi/create-document";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  SwaggerModule.setup("api", app, createOpenApiDocument(app));

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.use(cookieParser());
  app.enableCors({
    origin: process.env.UI_URL ?? "http://localhost:38470",
    credentials: true,
  });

  await app.listen(process.env.PORT || 38471, "0.0.0.0");
}
void bootstrap();
