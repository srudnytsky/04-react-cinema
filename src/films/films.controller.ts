import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ParseIdPipe } from '../common/pipes/parse-id.pipe.js';
import { CreateFilmDto } from './dto/create-film.dto.js';
import { UpdateFilmDto } from './dto/update-film.dto.js';
import { Film } from './entities/film.entity.js';
import { FilmsService } from './films.service.js';

@ApiTags('films')
@Controller('films')
export class FilmsController {
  constructor(private readonly filmsService: FilmsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a film' })
  @ApiCreatedResponse({ type: Film, description: 'Film created' })
  @ApiBadRequestResponse({
    description: 'A field is missing or has a wrong type',
  })
  create(@Body() dto: CreateFilmDto): Promise<Film> {
    return this.filmsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all films' })
  @ApiOkResponse({ type: [Film], description: 'All films, possibly empty' })
  findAll(): Promise<Film[]> {
    return this.filmsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a film' })
  @ApiOkResponse({ type: Film, description: 'The film' })
  @ApiNotFoundResponse({ description: 'No film with this id' })
  findOne(@Param('id', ParseIdPipe) id: string): Promise<Film> {
    return this.filmsService.getById(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a film' })
  @ApiOkResponse({ type: Film, description: 'The updated film' })
  @ApiBadRequestResponse({ description: 'A field has a wrong type' })
  @ApiNotFoundResponse({ description: 'No film with this id' })
  update(
    @Param('id', ParseIdPipe) id: string,
    @Body() dto: UpdateFilmDto,
  ): Promise<Film> {
    return this.filmsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a film' })
  @ApiNoContentResponse({ description: 'Film deleted' })
  @ApiNotFoundResponse({ description: 'No film with this id' })
  @ApiConflictResponse({ description: 'A showing references this film' })
  remove(@Param('id', ParseIdPipe) id: string): Promise<void> {
    return this.filmsService.remove(id);
  }
}
