import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

const FIRST_FILM_YEAR = 1888;

export class CreateFilmDto {
  @ApiProperty({ example: 'Тіні забутих предків' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 97, minimum: 1 })
  @IsInt()
  @Min(1)
  durationMinutes: number;

  @ApiProperty({ example: 1965, minimum: FIRST_FILM_YEAR })
  @IsInt()
  @Min(FIRST_FILM_YEAR)
  releaseYear: number;
}
