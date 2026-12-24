CREATE SCHEMA IF NOT EXISTS nk_books3;
REVOKE ALL ON SCHEMA nk_books3 FROM PUBLIC;
CREATE TABLE IF NOT EXISTS nk_books3.staff(uid text primary key,duty text NOT NULL CHECK(duty IN ('出納','會計','管理員')),history boolean NOT NULL);
CREATE TABLE IF NOT EXISTS nk_books3.books(area text primary key check(area in ('demo','trial')),rev int not null default 0,doc jsonb not null);
CREATE TABLE IF NOT EXISTS nk_books3.audit(id bigserial primary key,at timestamptz default now(),actor text,action text);
CREATE TABLE IF NOT EXISTS nk_books3.copies(id bigserial primary key,at timestamptz default now(),area text,rev int,doc jsonb,kind text);
REVOKE ALL ON ALL TABLES IN SCHEMA nk_books3 FROM PUBLIC;
