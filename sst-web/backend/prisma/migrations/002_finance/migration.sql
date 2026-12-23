begin;
create table books (id boolean primary key default true check(id), name text not null, address text, tax text, tally text not null);
create table periods(id text primary key,name text unique not null,starts date not null,ends date not null,locked boolean default false,check(starts<=ends),exclude using gist(daterange(starts,ends,'[]') with &&));
create table accounts(id text primary key,name text unique not null,kind text not null,groupname text not null,tally text unique not null,supplier text unique references suppliers, tax text);
alter table accounts add column category text;
create table centres(id text primary key,name text unique not null,tally text unique not null);
create table voucher_types(name text primary key,tally text not null);
create table vouchers(
id text primary key,number text unique not null,kind text not null,day date not null,period text not null references periods,
branch text not null references branches,farm text references farms,centre text references centres,
debit text not null references accounts,credit text not null references accounts,amount numeric(18,2) not null check(amount>0),
method text,invoice text,narration text not null,source text unique,against text references vouchers,reversal text unique references vouchers,
maker text not null references users,checker text references users,stage text default 'Draft',sync text default 'Pending Export',proof text,cleared text,
created timestamptz default now(),check(debit<>credit),check(maker<>checker),check(stage<>'Approved' or checker is not null));
create unique index purchase_invoice on vouchers(credit,lower(invoice)) where kind='Purchase' and stage<>'Rejected';
create index voucher_scope on vouchers(branch,day,farm);
create index voucher_allocation on vouchers(against);
create function protect_postings() returns trigger language plpgsql as $$
begin
 if tg_op='DELETE' then raise exception 'Vouchers must be retained'; end if;
 if old.stage='Approved' and (to_jsonb(new)-array['sync','proof','cleared']) is distinct from (to_jsonb(old)-array['sync','proof','cleared']) then
 raise exception 'Post an adjustment instead';
 end if;
 if new.stage='Approved' and old.stage<>'Approved' and (old.stage<>'Pending Approval' or not exists(select 1 from periods where id=new.period and not locked and new.day between starts and ends)) then
 raise exception 'Invalid posting period or approval';
 end if;
 return new;
end $$;
create trigger protect_postings before update or delete on vouchers for each row execute function protect_postings();
create table voucher_files(voucher text primary key references vouchers,content text not null);
create table financial_events(id bigserial primary key,voucher text references vouchers,actor text not null,event text not null,note text,created timestamptz default now());
create table finance_keys(actor text,key text,primary key(actor,key));
create table connector(id boolean primary key default true check(id),digest text unique,seen timestamptz);
create table outbox(voucher text primary key references vouchers,xml text not null,claim text,claimed timestamptz);
create table tally_receipts(voucher text primary key references vouchers,remote_id text unique not null);
create view journal as select id,day,branch,farm,period,centre,kind,number,debit account,amount signed from vouchers where stage='Approved'
union all select id,day,branch,farm,period,centre,kind,number,credit,-amount from vouchers where stage='Approved';
commit;
