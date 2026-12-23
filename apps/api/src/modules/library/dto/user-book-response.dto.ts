import { ApiProperty } from "@nestjs/swagger";
import { UserBookStatus } from "../types/user-book.type";

export class UserBookResponseDto {
  @ApiProperty({ example: "c45c54af-dab8-4d1e-a3d0-7d6c50a12345" })
  id: string;

  @ApiProperty({ example: "5fb28ee3-bf7d-4558-8ba3-e5e038e090dd" })
  userId: string;

  @ApiProperty({ example: "Harry Potter and the Philosopher's Stone" })
  title: string;

  @ApiProperty({ type: "string", nullable: true, example: "M6rFDQAAQBAJ" })
  externalId: string | null;

  @ApiProperty({ type: [String], example: ["J.K. Rowling"] })
  authors: string[];

  @ApiProperty({
    type: "string",
    nullable: true,
    example: "A fantasy novel about a young wizard",
  })
  description: string | null;

  @ApiProperty({
    type: "string",
    nullable: true,
    example: "https://books.google.com/book-cover.jpg",
  })
  cover: string | null;

  @ApiProperty({
    enum: UserBookStatus,
    enumName: "UserBookStatus",
    example: UserBookStatus.READING,
  })
  status: UserBookStatus;

  @ApiProperty({
    type: "integer",
    nullable: true,
    example: 4,
    description: "Legacy records can contain ratings above 5",
  })
  rating: number | null;

  @ApiProperty({
    type: "string",
    format: "date-time",
    example: "2026-05-16T12:30:00.000Z",
  })
  createdAt: Date;
}

export class DeleteUserBookResponseDto {
  @ApiProperty({ type: "integer", example: 1 })
  count: number;
}
