import { Module } from "@nestjs/common";
import { BooksService } from "./books.service";
import { BooksController } from "./books.controller";
import { HttpModule } from "@nestjs/axios";
import { PrismaModule } from "../prisma/prisma.module";
import {
  CATALOG_TIMEOUTS,
  DEFAULT_CATALOG_TIMEOUTS,
} from "./catalog/catalog-timeouts";
import { GoogleBooksCatalog } from "./catalog/google-books.catalog";
import { OpenLibraryCatalog } from "./catalog/open-library.catalog";

@Module({
  imports: [HttpModule, PrismaModule],
  controllers: [BooksController],
  providers: [
    BooksService,
    GoogleBooksCatalog,
    OpenLibraryCatalog,
    { provide: CATALOG_TIMEOUTS, useValue: DEFAULT_CATALOG_TIMEOUTS },
  ],
})
export class BooksModule {}
