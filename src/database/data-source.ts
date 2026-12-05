// Data source for the TypeORM CLI (migrations) and the seed script. It runs
// outside Nest, so it loads .env itself and validates it with the same class
// the application uses.
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { validateEnv } from '../config/env.validation.js';
import { buildDataSourceOptions } from './database.options.js';

const env = validateEnv(process.env);

export default new DataSource(
  buildDataSourceOptions({
    host: env.DB_HOST,
    port: env.DB_PORT,
    username: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
  }),
);
