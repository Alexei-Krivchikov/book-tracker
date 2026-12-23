import {
  ValidationPipe,
  type INestApplication,
  type ValidationError,
} from "@nestjs/common";

import { ApiProblem, type FieldProblem } from "./api-problem";
import { ProblemDetailsFilter } from "./problem-details.filter";

const validationCodes: Partial<Record<string, string>> = {
  isEmail: "INVALID_EMAIL",
  isString: "INVALID_TYPE",
  isArray: "INVALID_TYPE",
  isInt: "INVALID_INTEGER",
  isEnum: "INVALID_VALUE",
  min: "OUT_OF_RANGE",
  max: "OUT_OF_RANGE",
  minLength: "TOO_SHORT",
  maxLength: "TOO_LONG",
  whitelistValidation: "UNEXPECTED_FIELD",
};

function fieldProblems(errors: ValidationError[], prefix = ""): FieldProblem[] {
  return errors.flatMap(({ property, constraints, children }) => {
    const field = prefix + property;
    const problems = Object.keys(constraints ?? {}).map((constraint) => ({
      field,
      code: validationCodes[constraint] ?? "INVALID_VALUE",
    }));
    return children?.length
      ? problems.concat(fieldProblems(children, `${field}.`))
      : problems;
  });
}

export function configureHttpErrors(app: INestApplication) {
  app.useGlobalFilters(new ProblemDetailsFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: (errors: ValidationError[]) =>
        new ApiProblem("VALIDATION_FAILED", fieldProblems(errors)),
    }),
  );
}
