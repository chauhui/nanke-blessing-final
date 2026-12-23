CREATE SCHEMA IF NOT EXISTS nk_lab292;
REVOKE ALL ON SCHEMA nk_lab292 FROM PUBLIC;
CREATE TABLE IF NOT EXISTS nk_lab292.invites (
 digest text primary key, duty text unique not null check(duty in ('出納','會計','主管')),
 expires timestamptz not null, claimed text unique, disabled boolean default false not null);
CREATE TABLE IF NOT EXISTS nk_lab292.learners (
 uid text primary key, seed text, pending text, ticket text, pending_until timestamptz, last_step bigint default 0,
 sid text, until_at timestamptz, attempts int not null default 0, cooldown timestamptz,
 lesson int default 0 not null, annual int default 0 not null);
CREATE TABLE IF NOT EXISTS nk_lab292.room (
 id int primary key check (id=1), rev integer default 0, doc jsonb not null);
INSERT INTO nk_lab292.room(id,doc) VALUES(1,'{"round":1,"log":[],"receipt":null}') ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS nk_lab292.events(
 id bigserial primary key, at timestamptz not null default now(), uid text not null, duty text, action text not null, rev int);
CREATE TABLE IF NOT EXISTS nk_lab292.copies(
 id bigserial primary key, at timestamptz default now(), rev int, pack text not null, kind text not null,
 remote_path text, verified_at timestamptz);
CREATE TABLE IF NOT EXISTS nk_lab292.recovery(id bigint primary key, at timestamptz default now(), restored text not null);
REVOKE ALL ON ALL TABLES IN SCHEMA nk_lab292 FROM PUBLIC;
