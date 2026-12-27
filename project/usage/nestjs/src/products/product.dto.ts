import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export enum ProductStatus {
  ACTIVE = 'ACTIVE',
  DRAFT = 'DRAFT',
  ARCHIVED = 'ARCHIVED',
}

export class ProductDto {
  @ApiProperty({ example: 'b7e1c0a2-5d1f-4c6e-9a3b-0f2d7c1e8a41', description: 'Identificador del producto' })
  id!: string;

  @ApiProperty({ example: 'Teclado mecánico' })
  name!: string;

  @ApiPropertyOptional({ example: 'Switches rojos, layout ISO', nullable: true, type: String })
  description!: string | null;

  @ApiProperty({ example: 89.9, description: 'Precio en USD' })
  price!: number;

  @ApiProperty({ example: 12 })
  stock!: number;

  @ApiProperty({ enum: ProductStatus, example: ProductStatus.ACTIVE })
  status!: ProductStatus;

  @ApiProperty({ type: [String], example: ['periféricos', 'oficina'] })
  tags!: string[];

  @ApiProperty({ example: '2026-12-27T12:00:00.000Z' })
  createdAt!: string;
}

export class CreateProductDto {
  @ApiProperty({ example: 'Teclado mecánico', minLength: 2, maxLength: 80 })
  @IsString()
  name!: string;

  @ApiPropertyOptional({ example: 'Switches rojos', nullable: true, type: String })
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiProperty({ example: 89.9, minimum: 0 })
  @IsNumber()
  @Min(0)
  price!: number;

  @ApiProperty({ example: 12, minimum: 0 })
  @IsInt()
  @Min(0)
  stock!: number;

  @ApiPropertyOptional({ enum: ProductStatus, default: ProductStatus.DRAFT })
  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  tags?: string[];
}

export class UpdateProductDto extends CreateProductDto {}

export class PageMetaDto {
  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 10 })
  pageSize!: number;

  @ApiProperty({ example: 42 })
  total!: number;
}

export class ProductPageDto {
  @ApiProperty({ type: [ProductDto] })
  items!: ProductDto[];

  @ApiProperty({ type: PageMetaDto })
  meta!: PageMetaDto;
}

export class ErrorDto {
  @ApiProperty({ example: 404 })
  statusCode!: number;

  @ApiProperty({ example: 'Producto no encontrado' })
  message!: string;

  @ApiProperty({ example: 'Not Found' })
  error!: string;
}
