import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isPgError, PgErrorCode } from '../common/database/pg-error.js';
import { CreateHallDto } from './dto/create-hall.dto.js';
import { HallWithSeats, Seat } from './dto/seat.dto.js';
import { Hall } from './entities/hall.entity.js';

@Injectable()
export class HallsService {
  constructor(
    @InjectRepository(Hall)
    private readonly hallsRepository: Repository<Hall>,
  ) {}

  // The unique constraint on name decides, so two concurrent requests with
  // the same name cannot both succeed.
  async create(dto: CreateHallDto): Promise<Hall> {
    try {
      return await this.hallsRepository.save(this.hallsRepository.create(dto));
    } catch (error) {
      if (isPgError(error, PgErrorCode.UNIQUE_VIOLATION)) {
        throw new ConflictException(`Hall named "${dto.name}" already exists`);
      }
      throw error;
    }
  }

  findAll(): Promise<Hall[]> {
    return this.hallsRepository.find({ order: { name: 'ASC' } });
  }

  findById(id: string): Promise<Hall | null> {
    return this.hallsRepository.findOneBy({ id });
  }

  async getById(id: string): Promise<Hall> {
    const hall = await this.findById(id);
    if (!hall) {
      throw new NotFoundException(`Hall with id "${id}" not found`);
    }
    return hall;
  }

  async getWithSeats(id: string): Promise<HallWithSeats> {
    const hall = await this.getById(id);
    return { ...hall, seats: this.listSeats(hall) };
  }

  listSeats(hall: Hall): Seat[] {
    const seats: Seat[] = [];
    for (let row = 1; row <= hall.rows; row++) {
      for (let seat = 1; seat <= hall.seatsPerRow; seat++) {
        seats.push({ row, seat });
      }
    }
    return seats;
  }

  hasSeat(hall: Hall, { row, seat }: Seat): boolean {
    return row <= hall.rows && seat <= hall.seatsPerRow;
  }

  // The foreign key from showings is ON DELETE RESTRICT.
  async remove(id: string): Promise<void> {
    try {
      const { affected } = await this.hallsRepository.delete({ id });
      if (!affected) {
        throw new NotFoundException(`Hall with id "${id}" not found`);
      }
    } catch (error) {
      if (isPgError(error, PgErrorCode.FOREIGN_KEY_VIOLATION)) {
        throw new ConflictException(
          `Hall with id "${id}" cannot be deleted: it has showings`,
        );
      }
      throw error;
    }
  }
}
