import { PartialType } from '@nestjs/swagger';
import { CreateFilmDto } from './create-film.dto.js';

// skipNullProperties: false rejects an explicit null instead of writing it over
// the stored value; only an omitted field counts as "not updated".
export class UpdateFilmDto extends PartialType(CreateFilmDto, {
  skipNullProperties: false,
}) {}
