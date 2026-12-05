import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ParseIdPipe } from '../common/pipes/parse-id.pipe.js';
import { CreateShowingDto } from './dto/create-showing.dto.js';
import { ListShowingsQueryDto } from './dto/list-showings-query.dto.js';
import { ShowingDetails } from './dto/showing-details.dto.js';
import { ShowingsPage } from './dto/showings-page.dto.js';
import { Showing } from './entities/showing.entity.js';
import { ShowingsService } from './showings.service.js';

@ApiTags('showings')
@Controller('showings')
export class ShowingsController {
  constructor(private readonly showingsService: ShowingsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a showing' })
  @ApiCreatedResponse({ type: Showing, description: 'Showing created' })
  @ApiBadRequestResponse({
    description:
      'Film or hall not found, startsAt is invalid or in the past, or price is not a positive integer',
  })
  create(@Body() dto: CreateShowingDto): Promise<Showing> {
    return this.showingsService.create(dto);
  }

  @Get()
  @ApiOperation({
    summary: 'List showings, filtered, ordered by start time and paginated',
  })
  @ApiOkResponse({
    type: ShowingsPage,
    description:
      'One page of showings with film title and hall name, and the total count',
  })
  @ApiBadRequestResponse({
    description:
      'date is not in YYYY-MM-DD format, page or limit is not an integer in range, or sort is not asc/desc',
  })
  findAll(@Query() query: ListShowingsQueryDto): Promise<ShowingsPage> {
    return this.showingsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a showing' })
  @ApiOkResponse({
    type: ShowingDetails,
    description: 'The showing with film title and hall name',
  })
  @ApiNotFoundResponse({ description: 'No showing with this id' })
  findOne(@Param('id', ParseIdPipe) id: string): Promise<ShowingDetails> {
    return this.showingsService.getDetails(id);
  }
}
