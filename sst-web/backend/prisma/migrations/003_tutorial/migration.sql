create table tutorial_progress (
  account text primary key references users(id),
  state text not null check(state in ('started','skipped','completed')),
  checkpoint text,
  updated timestamptz not null default now()
);
