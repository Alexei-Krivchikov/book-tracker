import { Module } from "@nestjs/common";
import { WebSessionModule } from "../../auth/web-session.module";

import { CatalogModule } from "../catalog";
import { LibraryModule } from "../library";
import { BooksController } from "./books.controller";
import { BooksService } from "./books.service";

@Module({
  imports: [WebSessionModule, CatalogModule, LibraryModule],
  controllers: [BooksController],
  providers: [BooksService],
})
export class BookSearchModule {}
