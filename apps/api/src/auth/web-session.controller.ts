import { Body, Controller, Delete, Get, Headers, HttpCode, Post } from "@nestjs/common";
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiProperty,
  ApiSecurity,
  ApiTags,
} from "@nestjs/swagger";
import { ApiProblem } from "../common/http-errors/api-problem";
import { ApiProblemResponse } from "../common/http-errors/api-problem-response";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { WebSessionService, webSessionHeader } from "./web-session.service";

class WebSessionReaderDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  email!: string;
}

class WebSessionCreatedDto {
  @ApiProperty()
  token!: string;

  @ApiProperty({ type: String, format: "date-time" })
  expiresAt!: string;

  @ApiProperty({ type: WebSessionReaderDto })
  user!: WebSessionReaderDto;
}

@ApiTags("auth")
@Controller("auth/web-session")
export class WebSessionController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessions: WebSessionService,
  ) {}

  @Post()
  @ApiCreatedResponse({ type: WebSessionCreatedDto })
  @ApiProblemResponse(400, "Invalid input data")
  @ApiProblemResponse(401, "Invalid credentials")
  async create(@Body() dto: LoginDto) {
    const user = await this.auth.validateUser(dto.email, dto.password);
    if (!user) throw new ApiProblem("INVALID_CREDENTIALS");
    return this.sessions.create(user);
  }

  @Get()
  @ApiSecurity("web-session")
  @ApiOkResponse({ type: WebSessionReaderDto })
  @ApiProblemResponse(401, "Web session ended")
  reader(@Headers(webSessionHeader) token: string | undefined) {
    return this.sessions.reader(token);
  }

  @Delete()
  @HttpCode(204)
  @ApiSecurity("web-session")
  @ApiNoContentResponse({ description: "The web session has ended" })
  async revoke(@Headers(webSessionHeader) token: string | undefined) {
    await this.sessions.revoke(token);
  }
}
