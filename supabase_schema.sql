-- Jalankan di Supabase SQL Editor.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'technician' check (role in ('owner','admin','technician')),
  permissions jsonb not null default '{"create":true,"edit":false,"delete":false}'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists public.service_records (
  id uuid primary key,
  user_id uuid not null references auth.users(id),
  date date not null,
  unit text not null,
  shops text[] default '{}',
  shopPayment text default '',
  technicians text[] default '{}',
  deposit text default '',
  accessories text default '',
  serviceFee text default '',
  cleanFee numeric default 0,
  payment text default 'Tunai',
  work text default '',
  created_at timestamptz not null,
  updated_at timestamptz not null,
  created_by text,
  updated_by text,
  deleted boolean not null default false
);
alter table public.profiles enable row level security;
alter table public.service_records enable row level security;
create or replace function public.my_role() returns text language sql stable security definer set search_path=public
as $$ select role from public.profiles where id=auth.uid() $$;
create or replace function public.has_permission(p text) returns boolean language sql stable security definer set search_path=public
as $$ select coalesce((select role='owner' or coalesce((permissions->>p)::boolean,false) from public.profiles where id=auth.uid()),false) $$;
create policy "read own profile" on public.profiles for select to authenticated using (id=auth.uid() or public.my_role() in ('owner','admin'));
create policy "read records" on public.service_records for select to authenticated using (true);
create policy "insert records" on public.service_records for insert to authenticated with check (public.has_permission('create') and user_id=auth.uid());
create policy "update records" on public.service_records for update to authenticated using (public.has_permission('edit') or public.my_role() in ('owner','admin')) with check (public.has_permission('edit') or public.my_role() in ('owner','admin'));
create policy "delete records" on public.service_records for delete to authenticated using (public.has_permission('delete') or public.my_role() in ('owner','admin'));
-- Buat user lewat Authentication > Users, lalu buat profilnya:
-- insert into public.profiles(id,display_name,role,permissions)
-- values ('UUID_AUTH_USER','Admin Utama','owner','{"create":true,"edit":true,"delete":true}'::jsonb);
-- Contoh admin terbatas:
-- insert into public.profiles(id,display_name,role,permissions)
-- values ('UUID_AUTH_USER','Admin Shift','admin','{"create":true,"edit":true,"delete":false}'::jsonb);
-- Contoh teknisi:
-- insert into public.profiles(id,display_name,role,permissions)
-- values ('UUID_AUTH_USER','Teknisi','technician','{"create":true,"edit":false,"delete":false}'::jsonb);

-- Perubahan akun wajib melalui Edge Function manage-users; jangan izinkan update profiles langsung dari browser.
