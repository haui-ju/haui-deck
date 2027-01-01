import { Body, Controller, Get, HttpCode, InternalServerErrorException, Patch, Post, Query, Req, Res } from '@nestjs/common';
import { ApiBadRequestResponse, ApiHeader, ApiInternalServerErrorResponse, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ErrorDto } from '../products/product.dto';
import { ControlDto, LocaleDto, MeDto, SetLocaleDto, SetScenarioDto } from './me.dto';
import { SessionsService, sessionId, wait } from './sessions.service';

interface Request {
  headers: Record<string, string | string[] | undefined>;
}

interface Response {
  writableFinished: boolean;
  on: (event: 'close', listener: () => void) => void;
  status: (code: number) => { json: (body: unknown) => void };
}

const SESSION = { name: 'x-session', required: false, description: 'Identifica la sesión de prueba; sin ella, `anon`' };

/** AbortSignal que se dispara si el cliente corta la conexión antes de la respuesta. */
const abortOnClose = (res: Response): AbortSignal => {
  const controller = new AbortController();
  res.on('close', () => {
    if (!res.writableFinished) controller.abort();
  });
  return controller.signal;
};

@ApiTags('Me')
@ApiHeader(SESSION)
@Controller('v1')
export class MeController {
  constructor(private readonly sessions: SessionsService) {}

  @Get('me')
  @ApiOperation({ summary: 'Usuario actual', description: 'El resultado depende del escenario activo (ver /v1/control).' })
  @ApiOkResponse({ type: MeDto })
  @ApiInternalServerErrorResponse({ type: ErrorDto, description: 'Escenario `fail`' })
  async me(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<MeDto> {
    const session = this.sessions.get(sessionId(req.headers['x-session']));
    session.calls.me += 1;
    const name = 'Usuaria de prueba';
    switch (session.scenario) {
      case 'slow':
        await wait(session.ms, abortOnClose(res));
        return { name, locale: session.locale };
      case 'fail':
        throw new InternalServerErrorException('Fallo simulado');
      case 'bad-locale':
        return { name, locale: 'xx' };
      case 'region':
        return { name, locale: 'pt-BR' };
      default:
        return { name, locale: session.locale };
    }
  }

  @Patch('me/locale')
  @ApiOperation({ summary: 'Guarda el idioma del usuario' })
  @ApiOkResponse({ type: LocaleDto })
  @ApiBadRequestResponse({ type: ErrorDto, description: 'Idioma fuera de es, en, it, ja, pt' })
  setLocale(@Req() req: Request, @Body() body: SetLocaleDto): LocaleDto {
    const session = this.sessions.get(sessionId(req.headers['x-session']));
    session.calls.locale += 1;
    session.locale = body.locale;
    return { locale: session.locale };
  }

  @Post('control')
  @HttpCode(200)
  @ApiOperation({ summary: 'Fija el escenario de GET /v1/me para la sesión' })
  @ApiOkResponse({ type: ControlDto })
  @ApiBadRequestResponse({ type: ErrorDto })
  setScenario(@Req() req: Request, @Body() body: SetScenarioDto): ControlDto {
    const id = sessionId(req.headers['x-session']);
    const session = this.sessions.get(id);
    session.scenario = body.scenario;
    if (body.ms !== undefined) session.ms = body.ms;
    return this.state(id);
  }

  @Get('control')
  @ApiOperation({ summary: 'Estado de la sesión y conteo de llamadas' })
  @ApiOkResponse({ type: ControlDto })
  control(@Req() req: Request): ControlDto {
    return this.state(sessionId(req.headers['x-session']));
  }

  @Get('slow')
  @ApiOperation({ summary: 'Responde después de `ms`', description: 'Deja de esperar si el cliente corta la petición.' })
  @ApiQuery({ name: 'ms', required: false, type: Number, example: 3000 })
  @ApiOkResponse({ schema: { example: { ms: 3000 } } })
  async slow(@Query('ms') ms = '10000', @Res({ passthrough: true }) res: Response): Promise<{ ms: number }> {
    const value = Math.min(Math.max(Number(ms) || 0, 0), 120000);
    await wait(value, abortOnClose(res));
    return { ms: value };
  }

  @Get('fail')
  @ApiOperation({ summary: 'Falla con el estado pedido (500 por defecto)' })
  @ApiQuery({ name: 'status', required: false, type: Number, example: 500 })
  fail(@Query('status') status = '500', @Res() res: Response): void {
    const code = Number(status);
    const statusCode = Number.isInteger(code) && code >= 400 && code <= 599 ? code : 500;
    res.status(statusCode).json({ statusCode, message: 'Fallo simulado', error: 'Simulated' });
  }

  private state(id: string): ControlDto {
    const { locale, scenario, ms, calls } = this.sessions.get(id);
    return { session: id, scenario, ms, locale, calls: { ...calls } };
  }
}
