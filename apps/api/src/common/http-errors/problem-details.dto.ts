import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class FieldProblemDto {
  @ApiProperty({ example: "email" })
  field: string;

  @ApiProperty({ example: "INVALID_EMAIL" })
  code: string;
}

export class ProblemDetailsDto {
  @ApiProperty({ example: "/problems/book-already-added" })
  type: string;

  @ApiProperty({ example: "Book already added" })
  title: string;

  @ApiProperty({ type: "integer", example: 409 })
  status: number;

  @ApiProperty({ example: "BOOK_ALREADY_ADDED" })
  code: string;

  @ApiProperty({ format: "uuid" })
  requestId: string;

  @ApiPropertyOptional({ type: [FieldProblemDto] })
  errors?: FieldProblemDto[];
}
