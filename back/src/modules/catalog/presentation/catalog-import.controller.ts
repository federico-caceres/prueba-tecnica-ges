import {
  BadRequestException,
  Controller,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { CatalogDataImportService, validateImportVersion } from '../application/catalog-data-import.service';

type UploadedCsv = { buffer: Buffer };

@ApiTags('catalog')
@Controller('load')
export class CatalogImportController {
  constructor(private readonly catalogImport: CatalogDataImportService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }))
  @ApiOperation({ summary: 'Corregir e importar un catálogo CSV' })
  @ApiConsumes('multipart/form-data')
  @ApiQuery({ name: 'version', required: false, example: 'v1' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiOkResponse({ description: 'Resultado de corrección e importación.' })
  async load(
    @UploadedFile() file: UploadedCsv | undefined,
    @Query('version') version = 'v1',
  ) {
    if (!file) throw new BadRequestException('Debes adjuntar el archivo CSV en el campo "file".');
    try {
      validateImportVersion(version);
    } catch (error) {
      throw new BadRequestException(error instanceof Error ? error.message : String(error));
    }
    return this.catalogImport.synchronizeCsv(file.buffer.toString('utf8'), version);
  }
}
