import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { webSessionHeader } from "../auth/web-session.service";
import { problemResponse } from "../common/http-errors/api-problem-response";
import {
  FieldProblemDto,
  ProblemDetailsDto,
} from "../common/http-errors/problem-details.dto";

export function createOpenApiDocument(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle("Book Tracker API")
    .setDescription("API documentation for Book Tracker")
    .setVersion("1.0")
    .addBearerAuth(
      {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
      "access-token",
    )
    .addApiKey({ type: "apiKey", in: "header", name: webSessionHeader }, "web-session")
    .addGlobalResponse(problemResponse(500, "Internal server error"))
    .build();

  return SwaggerModule.createDocument(app, config, {
    extraModels: [ProblemDetailsDto, FieldProblemDto],
  });
}
