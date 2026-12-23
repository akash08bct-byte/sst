create table "Session"(id text primary key,account text not null,refresh text unique not null,expires timestamptz not null,until timestamptz not null);
create table secrets(account text primary key,password text,otp text,forced boolean default true,reset text,deadline timestamptz);
create table commands(actor text,key text,result jsonb,primary key(actor,key));
create table reads(actor text,event text,primary key(actor,event));
create table branches(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"code" text not null unique,"name" text not null,"address" text not null,"phone" text not null
);
create index on branches(created);
create table roles(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"name" text not null unique,"permissions" text not null,"scope" text not null
);
create index on roles(created);
create table users(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"employee" text not null unique,"username" text not null unique,"role" text references roles(id) not null,"branch" text references branches(id),"phone" text
);
create index on users(created);
create table categories(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"name" text not null,"fields" text
);
create index on categories(created);
create table farms(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"branch" text references branches(id) not null,"name" text not null,"owner" text not null,"phone" text not null,"location" text not null,"supervisor" text references users(id) not null,"category" text references categories(id) not null,"capacity" numeric(16,3) check("capacity">=0) not null,"registered" text not null,"notes" text
);
create index on farms(created);
create table activities(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"farm" text references farms(id) not null,"day" text not null,"batch" text,"observations" text not null,"issues" text,"followUp" text,"details" text
,unique nulls not distinct(farm,day,batch));
create index on activities(created);
create table visits(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"farm" text references farms(id) not null,"day" text not null,"observations" text not null,"issues" text
);
create index on visits(created);
create table suppliers(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"name" text not null,"phone" text not null
);
create index on suppliers(created);
create table items(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"kind" text not null,"name" text not null,"categoryName" text not null,"unit" text not null,"minimum" numeric(16,3) check("minimum">=0) not null
);
create index on items(created);
create table orders(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"branch" text references branches(id) not null,"supplier" text references suppliers(id) not null,"item" text references items(id) not null,"quantity" numeric(16,3) check("quantity">=0) not null,"amount" numeric(16,3) check("amount">=0) not null
);
create index on orders(created);
create table lots(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"branch" text references branches(id) not null,"item" text references items(id) not null,"batch" text not null,"expiry" text,"manufactured" text,"cost" numeric(16,3) check("cost">=0) not null,"supplier" text references suppliers(id) not null
,physical numeric default 0 check(physical>=0),reserved numeric default 0 check(reserved between 0 and physical),unique(branch,item,batch));
create index on lots(created);
create table requests(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"farm" text references farms(id) not null,"item" text references items(id) not null,"quantity" numeric(16,3) check("quantity">=0) not null,"reason" text
,approved numeric default 0,sent numeric default 0,received numeric default 0,used numeric default 0,returned numeric default 0);
create index on requests(created);
create table vehicles(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"registration" text not null unique
);
create index on vehicles(created);
create table drivers(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"name" text not null,"phone" text not null
);
create index on drivers(created);
create table trips(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"request" text references requests(id) not null,"vehicle" text references vehicles(id) not null,"driver" text references drivers(id) not null,"charges" numeric(16,3) check("charges">=0) not null,"fuel" numeric(16,3) check("fuel">=0) not null
);
create index on trips(created);
create table expenses(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"branch" text references branches(id) not null,"farm" text references farms(id),"supplier" text references suppliers(id) not null,"invoice" text not null unique,"categoryName" text not null,"amount" numeric(16,3) check("amount">=0) not null
,paid numeric default 0 check(paid between 0 and amount));
create index on expenses(created);
create table payments(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"expense" text references expenses(id) not null,"amount" numeric(16,3) check("amount">=0) not null,"reference" text not null
);
create index on payments(created);
create table mappings(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"name" text not null unique,"ledger" text not null,"voucher" text not null
);
create index on mappings(created);
create table exports(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"expense" text references expenses(id) not null,"reference" text not null
,unique(expense));
create index on exports(created);
create table ledger(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"lot" text references lots(id) not null,"farm" text references farms(id),"request" text references requests(id),"movement" text not null,"quantity" numeric(16,3) check("quantity">=0) not null
);
create index on ledger(created);
create table history(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"resource" text not null,"reference" text not null,"action" text not null,"details" text
);
create index on history(created);
create table settings(id text primary key,ref text unique,status text not null,version int default 1,created timestamptz default now(),updated timestamptz default now(),actor text,
"name" text not null unique,"value" text not null
);
create index on settings(created);
create table allocations(request text references requests,lot text references lots,held numeric,transit numeric default 0,balance numeric default 0,primary key(request,lot));
create unique index busy on trips(vehicle) where status in ('Pending','Moving');
create index on history(reference);
create index on farms(supervisor);
