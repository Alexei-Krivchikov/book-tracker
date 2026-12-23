import { ApiResponse, getSchemaPath } from "@nestjs/swagger";
import { ProblemDetailsDto } from "./problem-details.dto";

export function problemResponse(status: number, description: string) {
  return {
    status,
    description,
    content: {
      "application/problem+json": {
        schema: { $ref: getSchemaPath(ProblemDetailsDto) },
      },
    },
  };
}

export function ApiProblemResponse(status: number, description: string) {
  return ApiResponse(problemResponse(status, description));
}
