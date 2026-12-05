import { HttpStatus, ParseUUIDPipe } from '@nestjs/common';

// A malformed id cannot belong to any record, so the API answers 404 for it,
// the same as for a well-formed id that does not exist.
export const ParseIdPipe = new ParseUUIDPipe({
  errorHttpStatusCode: HttpStatus.NOT_FOUND,
});
