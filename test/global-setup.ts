import { execSync } from 'node:child_process';

// e2e tests truncate every table, so they run against a separate database
// (created by docker/init-test-db.sql). Migrations are applied through the
// same CLI path as in development.
export const TEST_DB_NAME = 'cinema_test';

export default function setup(): void {
  execSync('npm run migration:run', {
    stdio: 'inherit',
    env: { ...process.env, DB_NAME: TEST_DB_NAME },
  });
}
