alter table dartly.players add column recovery_hash text;
create table dartly.webkeys (
 id integer primary key check(id=1), public_key text not null, private_key text not null
);
create table dartly.reminders(
 endpoint text primary key, player integer not null references dartly.players on delete cascade,
 subscription jsonb not null, hour integer not null check(hour in (9,13,19)),
 last_day integer
);
create index reminders_by_hour on dartly.reminders(hour);
