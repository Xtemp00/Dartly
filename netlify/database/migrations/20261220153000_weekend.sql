-- Only explicitly ranked solo attempts are published. Previous games remain private.
alter table dartly.matches add column weekend integer;
create index weekend_scores on dartly.matches(weekend,player,result desc) where weekend is not null;
create table dartly.weekend_results(
 weekend integer not null,
 viewer integer not null references dartly.players on delete cascade,
 player integer not null references dartly.players on delete cascade,
 result integer not null, place integer not null, participants integer not null,
 primary key(weekend,viewer,player)
);
create index weekend_prizes on dartly.weekend_results(viewer,weekend) where viewer=player and place=1 and participants>1;
