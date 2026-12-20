create schema dartly;
revoke all on schema dartly from public;
create table dartly.players (
  id integer generated always as identity primary key,
  nickname text not null check (nickname ~ '^[A-Za-z0-9_-]{3,18}$'),
  email text unique,
  salt text not null,
  password_hash text not null
);
create unique index players_nickname on dartly.players(lower(nickname));
create table dartly.sessions (
  token_hash text primary key,
  player integer not null references dartly.players on delete cascade,
  expires timestamptz not null default now() + interval '30 days'
);
create index sessions_expiry on dartly.sessions(expires);
create table dartly.attempts (
  key_hash text primary key,
  attempts integer not null default 1,
  expires timestamptz not null default now() + interval '10 minutes'
);
create table dartly.codes (
  ticket text primary key,
  email text not null,
  nickname text not null,
  salt text not null,
  password_hash text not null,
  code_hash text not null,
  attempts integer not null default 0,
  expires timestamptz not null default now() + interval '10 minutes'
);
create table dartly.matches (
  player integer not null references dartly.players on delete cascade,
  uuid text not null,
  day integer,
  result integer,
  game jsonb not null,
  created_at timestamptz not null default now(),
  primary key (player,uuid),
  unique (player,day)
);
create index matches_daily on dartly.matches(day,result) where day is not null;
create table dartly.friends (
  sender integer not null references dartly.players on delete cascade,
  receiver integer not null references dartly.players on delete cascade,
  accepted boolean not null default false,
  check (sender <> receiver),
  primary key (sender,receiver)
);
create unique index friendship_pair on dartly.friends(least(sender,receiver),greatest(sender,receiver));
create index friendship_receiver on dartly.friends(receiver);
