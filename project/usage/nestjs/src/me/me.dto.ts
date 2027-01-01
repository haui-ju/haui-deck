import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export const LOCALES = ['es', 'en', 'it', 'ja', 'pt'] as const;
export const SCENARIOS = ['ok', 'slow', 'fail', 'bad-locale', 'region'] as const;

export type Scenario = (typeof SCENARIOS)[number];

export class MeDto {
  @ApiProperty({ example: 'Usuaria de prueba' })
  name!: string;

  @ApiProperty({ nullable: true, type: String, example: 'es', description: 'Idioma guardado; null si aún no se eligió (o el del escenario activo)' })
  locale!: string | null;
}

export class LocaleDto {
  @ApiProperty({ example: 'es' })
  locale!: string;
}

export class SetLocaleDto {
  @ApiProperty({ enum: LOCALES, example: 'es' })
  @IsString()
  @IsIn(LOCALES)
  locale!: string;
}

export class SetScenarioDto {
  @ApiProperty({ enum: SCENARIOS, example: 'slow' })
  @IsIn(SCENARIOS)
  scenario!: Scenario;

  @ApiPropertyOptional({ example: 10000, minimum: 0, maximum: 120000, description: 'Espera de `slow` en ms (10000 por defecto)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(120000)
  ms?: number;
}

export class CallsDto {
  @ApiProperty({ example: 3, description: 'Llamadas a GET /v1/me' })
  me!: number;

  @ApiProperty({ example: 1, description: 'Llamadas a PATCH /v1/me/locale' })
  locale!: number;
}

export class ControlDto {
  @ApiProperty({ example: 'anon' })
  session!: string;

  @ApiProperty({ enum: SCENARIOS, example: 'ok' })
  scenario!: Scenario;

  @ApiProperty({ example: 10000 })
  ms!: number;

  @ApiProperty({ nullable: true, type: String, example: null })
  locale!: string | null;

  @ApiProperty({ type: CallsDto })
  calls!: CallsDto;
}
