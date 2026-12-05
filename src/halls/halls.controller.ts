import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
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
import { CreateHallDto } from './dto/create-hall.dto.js';
import { HallWithSeats } from './dto/seat.dto.js';
import { Hall } from './entities/hall.entity.js';
import { HallsService } from './halls.service.js';

@ApiTags('halls')
@Controller('halls')
export class HallsController {
  constructor(private readonly hallsService: HallsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a hall' })
  @ApiCreatedResponse({ type: Hall, description: 'Hall created' })
  @ApiBadRequestResponse({
    description:
      'A field is missing, has a wrong type or is not a positive integer',
  })
  @ApiConflictResponse({ description: 'A hall with this name already exists' })
  create(@Body() dto: CreateHallDto): Promise<Hall> {
    return this.hallsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all halls' })
  @ApiOkResponse({ type: [Hall], description: 'All halls' })
  findAll(): Promise<Hall[]> {
    return this.hallsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a hall with its seats' })
  @ApiOkResponse({ type: HallWithSeats, description: 'The hall and its seats' })
  @ApiNotFoundResponse({ description: 'No hall with this id' })
  findOne(@Param('id', ParseIdPipe) id: string): Promise<HallWithSeats> {
    return this.hallsService.getWithSeats(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a hall' })
  @ApiNoContentResponse({ description: 'Hall deleted' })
  @ApiNotFoundResponse({ description: 'No hall with this id' })
  @ApiConflictResponse({ description: 'A showing references this hall' })
  remove(@Param('id', ParseIdPipe) id: string): Promise<void> {
    return this.hallsService.remove(id);
  }
}
