import { Module } from "@nestjs/common";

import { CatalogModule } from "../catalog";
import { LibraryModule } from "../library";
import { BooksController } from "./books.controller";
import { BooksService } from "./books.service";

@Module({
  imports: [CatalogModule, LibraryModule],
  controllers: [BooksController],
  providers: [BooksService],
})
export class BookSearchModule {}
