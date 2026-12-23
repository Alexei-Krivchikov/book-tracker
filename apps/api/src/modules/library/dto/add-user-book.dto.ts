import { UserBookStatus } from "../types/user-book.type";
import {
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class AddUserBookDto {
  @ApiProperty({
    example: "Harry Potter and the Philosopher's Stone",
    description: "Book title",
  })
  @IsString()
  title: string;

  @ApiProperty({
    example: "M6rFDQAAQBAJ",
    minLength: 1,
    description: "External provider ID (Google Books etc.)",
  })
  @IsOptional()
  @IsString()
  externalId?: string;

  @ApiProperty({
    example: ["J.K. Rowling"],
    description: "Book authors",
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  authors: string[];

  @ApiPropertyOptional({
    type: "string",
    nullable: true,
    example: "https://books.google.com/cover.jpg",
    description: "Book cover URL",
  })
  @IsOptional()
  @IsString()
  cover?: string | null;

  @ApiProperty({
    enum: UserBookStatus,
    enumName: "UserBookStatus",
    example: UserBookStatus.PLANNED,
    description: "Current reading status",
  })
  @IsEnum(UserBookStatus)
  status: UserBookStatus;

  @ApiPropertyOptional({
    type: "integer",
    nullable: true,
    example: 4,
    description: "Book rating from 1 to 5",
    minimum: 1,
    maximum: 5,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number | null;

  @ApiPropertyOptional({
    type: "string",
    nullable: true,
    example: "A fantasy novel about a young wizard.",
    description: "Book description",
  })
  @IsOptional()
  @IsString()
  description?: string | null;
}
