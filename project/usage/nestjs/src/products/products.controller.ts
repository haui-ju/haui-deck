import { Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, ParseIntPipe, Post, Put, Query } from '@nestjs/common';
import { ApiNoContentResponse, ApiCreatedResponse, ApiOkResponse, ApiNotFoundResponse, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { randomUUID } from 'node:crypto';
import { CreateProductDto, ErrorDto, ProductDto, ProductPageDto, ProductStatus, UpdateProductDto } from './product.dto';

const store = new Map<string, ProductDto>();

const seed = (name: string, price: number, stock: number, status: ProductStatus): void => {
  const id = randomUUID();
  store.set(id, { id, name, description: null, price, stock, status, tags: [], createdAt: new Date().toISOString() });
};
seed('Teclado mecánico', 89.9, 12, ProductStatus.ACTIVE);
seed('Monitor 27"', 289, 4, ProductStatus.ACTIVE);
seed('Cable HDMI', 9.5, 0, ProductStatus.ARCHIVED);

@ApiTags('Products')
@Controller('v1/products')
export class ProductsController {
  @Get()
  @ApiOperation({ summary: 'Lista los productos', description: 'Paginada; filtra por estado.' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, type: Number, example: 10 })
  @ApiQuery({ name: 'status', required: false, enum: ProductStatus })
  @ApiOkResponse({ type: ProductPageDto })
  list(@Query('page') page = '1', @Query('pageSize') pageSize = '10', @Query('status') status?: ProductStatus): ProductPageDto {
    const all = [...store.values()].filter((p) => !status || p.status === status);
    const size = Number(pageSize);
    const from = (Number(page) - 1) * size;
    return { items: all.slice(from, from + size), meta: { page: Number(page), pageSize: size, total: all.length } };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de un producto' })
  @ApiParam({ name: 'id', example: 'b7e1c0a2-5d1f-4c6e-9a3b-0f2d7c1e8a41' })
  @ApiOkResponse({ type: ProductDto })
  @ApiNotFoundResponse({ type: ErrorDto })
  get(@Param('id') id: string): ProductDto {
    const product = store.get(id);
    if (!product) throw new NotFoundException('Producto no encontrado');
    return product;
  }

  @Post()
  @ApiOperation({ summary: 'Crea un producto' })
  @ApiCreatedResponse({ type: ProductDto })
  create(@Body() body: CreateProductDto): ProductDto {
    const id = randomUUID();
    const product: ProductDto = {
      id,
      name: body.name,
      description: body.description ?? null,
      price: body.price,
      stock: body.stock,
      status: body.status ?? ProductStatus.DRAFT,
      tags: body.tags ?? [],
      createdAt: new Date().toISOString(),
    };
    store.set(id, product);
    return product;
  }

  @Put(':id')
  @ApiOperation({ summary: 'Reemplaza un producto' })
  @ApiOkResponse({ type: ProductDto })
  @ApiNotFoundResponse({ type: ErrorDto })
  update(@Param('id') id: string, @Body() body: UpdateProductDto): ProductDto {
    const current = store.get(id);
    if (!current) throw new NotFoundException('Producto no encontrado');
    const next: ProductDto = { ...current, ...body, description: body.description ?? null, status: body.status ?? current.status, tags: body.tags ?? [] };
    store.set(id, next);
    return next;
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Elimina un producto' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ type: ErrorDto })
  remove(@Param('id') id: string): void {
    if (!store.delete(id)) throw new NotFoundException('Producto no encontrado');
  }
}
