import { Module } from "@nestjs/common";
import { BooksService } from "./books.service";
import { BooksController } from "./books.controller";
import { HttpModule } from "@nestjs/axios";
import { PrismaModule } from "../prisma/prisma.module";
import {
  CATALOG_TIMEOUTS,
  DEFAULT_CATALOG_TIMEOUTS,
} from "./catalog/catalog-timeouts";

@Module({
  imports: [HttpModule, PrismaModule],
  controllers: [BooksController],
  providers: [
    BooksService,
    { provide: CATALOG_TIMEOUTS, useValue: DEFAULT_CATALOG_TIMEOUTS },
  ],
})
export class BooksModule {}
