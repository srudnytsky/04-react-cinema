import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { isUUID } from 'class-validator';
import { Repository } from 'typeorm';
import { FilmsService } from '../films/films.service.js';
import { Hall } from '../halls/entities/hall.entity.js';
import { HallsService } from '../halls/halls.service.js';
import { CreateShowingDto } from './dto/create-showing.dto.js';
import { ListShowingsQueryDto } from './dto/list-showings-query.dto.js';
import { ShowingDetails } from './dto/showing-details.dto.js';
import { ShowingsPage } from './dto/showings-page.dto.js';
import { Showing } from './entities/showing.entity.js';

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class ShowingsService {
  constructor(
    @InjectRepository(Showing)
    private readonly showingsRepository: Repository<Showing>,
    private readonly filmsService: FilmsService,
    private readonly hallsService: HallsService,
  ) {}

  async create(dto: CreateShowingDto): Promise<Showing> {
    if (!(await this.filmsService.findById(dto.filmId))) {
      throw new BadRequestException(`Film with id "${dto.filmId}" not found`);
    }
    if (!(await this.hallsService.findById(dto.hallId))) {
      throw new BadRequestException(`Hall with id "${dto.hallId}" not found`);
    }
    // The client may send any UTC offset; timestamptz stores the instant.
    const startsAt = new Date(dto.startsAt);
    if (startsAt.getTime() < Date.now()) {
      throw new BadRequestException('startsAt must not be in the past');
    }

    const showing = await this.showingsRepository.save(
      this.showingsRepository.create({ ...dto, startsAt }),
    );
    return this.toPlain(showing);
  }

  // Filtering, ordering and paging all happen in one SQL query (plus COUNT).
  async findAll({
    filmId,
    date,
    page,
    limit,
    sort,
  }: ListShowingsQueryDto): Promise<ShowingsPage> {
    // The column is uuid, so a malformed filmId matches nothing; comparing it
    // in SQL would fail with a type error instead.
    if (filmId !== undefined && !isUUID(filmId)) {
      return { items: [], total: 0, page, limit };
    }

    const query = this.showingsRepository
      .createQueryBuilder('showing')
      // Only the names are needed from the joined tables.
      .innerJoin('showing.film', 'film')
      .addSelect(['film.id', 'film.title'])
      .innerJoin('showing.hall', 'hall')
      .addSelect(['hall.id', 'hall.name']);

    if (filmId) {
      query.andWhere('showing.filmId = :filmId', { filmId });
    }
    if (date) {
      // A half-open range of the UTC day keeps the index on starts_at usable.
      const dayStart = new Date(`${date}T00:00:00.000Z`);
      query.andWhere(
        'showing.startsAt >= :dayStart AND showing.startsAt < :dayEnd',
        {
          dayStart,
          dayEnd: new Date(dayStart.getTime() + DAY_MS),
        },
      );
    }

    const order = sort === 'desc' ? 'DESC' : 'ASC';
    const [showings, total] = await query
      .orderBy('showing.startsAt', order)
      .addOrderBy('showing.id', 'ASC')
      // Both joins are many-to-one and never multiply rows, so plain
      // OFFSET/LIMIT is exact; skip/take would add a DISTINCT subquery.
      .offset((page - 1) * limit)
      .limit(limit)
      .getManyAndCount();

    return {
      items: showings.map((showing) => this.toDetails(showing)),
      total,
      page,
      limit,
    };
  }

  async getById(id: string): Promise<Showing> {
    const showing = await this.showingsRepository.findOneBy({ id });
    if (!showing) {
      throw new NotFoundException(`Showing with id "${id}" not found`);
    }
    return showing;
  }

  // The hall comes along because booking checks seats against its size.
  async getWithHall(id: string): Promise<Showing & { hall: Hall }> {
    const showing = await this.showingsRepository.findOne({
      where: { id },
      relations: { hall: true },
    });
    if (!showing) {
      throw new NotFoundException(`Showing with id "${id}" not found`);
    }
    return showing as Showing & { hall: Hall };
  }

  async getDetails(id: string): Promise<ShowingDetails> {
    const showing = await this.showingsRepository.findOne({
      where: { id },
      relations: { film: true, hall: true },
    });
    if (!showing) {
      throw new NotFoundException(`Showing with id "${id}" not found`);
    }
    return this.toDetails(showing);
  }

  private toPlain({ id, filmId, hallId, startsAt, price }: Showing): Showing {
    return { id, filmId, hallId, startsAt, price };
  }

  private toDetails({
    id,
    film,
    hall,
    startsAt,
    price,
  }: Showing): ShowingDetails {
    return {
      id,
      filmTitle: film!.title,
      hallName: hall!.name,
      startsAt,
      price,
    };
  }
}
