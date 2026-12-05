import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isPgError, PgErrorCode } from '../common/database/pg-error.js';
import { CreateFilmDto } from './dto/create-film.dto.js';
import { UpdateFilmDto } from './dto/update-film.dto.js';
import { Film } from './entities/film.entity.js';

@Injectable()
export class FilmsService {
  constructor(
    @InjectRepository(Film)
    private readonly filmsRepository: Repository<Film>,
  ) {}

  create(dto: CreateFilmDto): Promise<Film> {
    return this.filmsRepository.save(this.filmsRepository.create(dto));
  }

  findAll(): Promise<Film[]> {
    return this.filmsRepository.find({ order: { title: 'ASC', id: 'ASC' } });
  }

  findById(id: string): Promise<Film | null> {
    return this.filmsRepository.findOneBy({ id });
  }

  async getById(id: string): Promise<Film> {
    const film = await this.findById(id);
    if (!film) {
      throw new NotFoundException(`Film with id "${id}" not found`);
    }
    return film;
  }

  async update(id: string, dto: UpdateFilmDto): Promise<Film> {
    const film = await this.getById(id);
    return this.filmsRepository.save(this.filmsRepository.merge(film, dto));
  }

  // The foreign key from showings is ON DELETE RESTRICT, so the database
  // itself refuses to delete a film that still has showings.
  async remove(id: string): Promise<void> {
    try {
      const { affected } = await this.filmsRepository.delete({ id });
      if (!affected) {
        throw new NotFoundException(`Film with id "${id}" not found`);
      }
    } catch (error) {
      if (isPgError(error, PgErrorCode.FOREIGN_KEY_VIOLATION)) {
        throw new ConflictException(
          `Film with id "${id}" cannot be deleted: it has showings`,
        );
      }
      throw error;
    }
  }
}
