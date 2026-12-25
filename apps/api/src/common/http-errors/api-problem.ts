import { HttpException, HttpStatus } from "@nestjs/common";

const problems = {
  BOOK_ALREADY_ADDED: {
    status: HttpStatus.CONFLICT,
    title: "Book already added",
  },
  CATALOG_UNAVAILABLE: {
    status: HttpStatus.BAD_GATEWAY,
    title: "Book catalog is temporarily unavailable",
  },
  EMAIL_ALREADY_REGISTERED: {
    status: HttpStatus.CONFLICT,
    title: "Email already registered",
  },
  INVALID_CREDENTIALS: {
    status: HttpStatus.UNAUTHORIZED,
    title: "Invalid credentials",
  },
  WEB_SESSION_ENDED: {
    status: HttpStatus.UNAUTHORIZED,
    title: "Web session ended",
  },
  VALIDATION_FAILED: {
    status: HttpStatus.BAD_REQUEST,
    title: "Invalid request",
  },
} as const;

export type FieldProblem = {
  field: string;
  code: string;
};

export class ApiProblem extends HttpException {
  constructor(
    readonly code: keyof typeof problems,
    readonly errors?: FieldProblem[],
  ) {
    const { status, title } = problems[code];
    super(title, status);
  }

  get type() {
    return `/problems/${this.code.toLowerCase().replaceAll("_", "-")}`;
  }
}
