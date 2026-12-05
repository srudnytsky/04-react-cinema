-- Separate database for e2e tests: they truncate every table before each test,
-- so they must not touch the development data.
CREATE DATABASE cinema_test;
