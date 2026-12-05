import { ApiProperty } from '@nestjs/swagger';
import { ShowingDetails } from './showing-details.dto.js';

export class ShowingsPage {
  @ApiProperty({ type: [ShowingDetails], description: 'Showings of this page' })
  items: ShowingDetails[];

  @ApiProperty({
    example: 42,
    description: 'Number of showings matching the filters, on all pages',
  })
  total: number;

  @ApiProperty({ example: 1, description: 'Current page number' })
  page: number;

  @ApiProperty({ example: 20, description: 'Page size' })
  limit: number;
}
