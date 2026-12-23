import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";

import { GoogleBooksCatalog } from "./adapters/google-books.catalog";
import { OpenLibraryCatalog } from "./adapters/open-library.catalog";
import { CATALOG_TIMEOUTS, DEFAULT_CATALOG_TIMEOUTS } from "./catalog-timeouts";
import { CatalogService } from "./catalog.service";

@Module({
  imports: [HttpModule],
  providers: [
    CatalogService,
    GoogleBooksCatalog,
    OpenLibraryCatalog,
    { provide: CATALOG_TIMEOUTS, useValue: DEFAULT_CATALOG_TIMEOUTS },
  ],
  exports: [CatalogService],
})
export class CatalogModule {}
