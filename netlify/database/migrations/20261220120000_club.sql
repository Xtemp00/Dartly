alter table dartly.players add column look jsonb, add column public_stats boolean not null default false;
create table dartly.leagues(
 code text primary key, title text not null,
 creator integer not null references dartly.players on delete cascade
);
create table dartly.members(
 code text references dartly.leagues on delete cascade,
 player integer references dartly.players on delete cascade,
 primary key(code,player)
);
create index members_by_player on dartly.members(player);
create table dartly.duels(
 code text primary key, mode text not null,
 creator integer not null references dartly.players on delete cascade,
 opponent integer references dartly.players on delete cascade,
 expires timestamptz not null default now()+interval '24 hours',
 check(creator<>opponent)
);
create index challenges_sent on dartly.duels(creator);
create index challenges_received on dartly.duels(opponent);
alter table dartly.matches add column duel text references dartly.duels on delete set null;
create unique index duel_score on dartly.matches(duel,player) where duel is not null;
create table dartly.reactions(
 player integer references dartly.players on delete cascade,
 recipient integer, day integer,
 emoji text not null, primary key(player,recipient,day),
 foreign key(recipient,day) references dartly.matches(player,day) on delete cascade
);
