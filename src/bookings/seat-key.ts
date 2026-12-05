import { Seat } from '../halls/dto/seat.dto.js';

export const seatKey = ({ row, seat }: Seat): string => `${row}:${seat}`;
