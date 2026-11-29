-- Gym Plan — thiết lập Supabase cho bản web (chạy 1 lần trong Supabase → SQL Editor → New query → Run)
-- Chỉ những email có trong bảng `members` mới đọc/ghi được dữ liệu.

create table if not exists public.members (
  email text primary key
);

create table if not exists public.docs (
  id text primary key,
  body jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);

alter table public.members enable row level security;
alter table public.docs enable row level security;

-- Người đang đăng nhập có trong danh sách members không
create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where lower(email) = lower(auth.jwt() ->> 'email'));
$$;

drop policy if exists "members read docs" on public.docs;
drop policy if exists "members insert docs" on public.docs;
drop policy if exists "members update docs" on public.docs;
drop policy if exists "members delete docs" on public.docs;
drop policy if exists "members see themselves" on public.members;

create policy "members read docs" on public.docs for select to authenticated using (public.is_member());
create policy "members insert docs" on public.docs for insert to authenticated with check (public.is_member());
create policy "members update docs" on public.docs for update to authenticated using (public.is_member()) with check (public.is_member());
create policy "members delete docs" on public.docs for delete to authenticated using (public.is_member());
-- mỗi người chỉ thấy dòng email của chính mình (để app biết mình có được phép không)
create policy "members see themselves" on public.members for select to authenticated using (lower(email) = lower(auth.jwt() ->> 'email'));

-- cập nhật tức thì giữa các máy
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;

-- ⬇️ THAY 2 email dưới đây bằng email thật của bạn và người dùng chung, rồi Run
insert into public.members (email) values
  ('EMAIL_CUA_BAN@example.com'),
  ('EMAIL_NGUOI_KIA@example.com')
on conflict do nothing;
