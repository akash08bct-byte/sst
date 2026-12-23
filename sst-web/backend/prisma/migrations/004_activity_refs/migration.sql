begin;
lock table activities in access exclusive mode;
create sequence activity_ref_seq owned by activities.ref;

-- Preserve the previous labels for historical lookups without exposing them in the grid.
create table activity_legacy_refs (
  activity text primary key references activities(id),
  old_ref text unique not null
);
insert into activity_legacy_refs select id,ref from activities;

create function activity_reference(n bigint) returns text
language sql immutable strict as $$
  select 'ACT-' || lpad(n::text, greatest(4, length(n::text)), '0')
$$;

with numbered as (
  select id, row_number() over (order by created, id) as n from activities
)
update activities a set ref=activity_reference(numbered.n)
from numbered where numbered.id=a.id;
select setval('activity_ref_seq', count(*)+1, false) from activities;
alter table activities alter column ref set default activity_reference(nextval('activity_ref_seq'));
commit;
