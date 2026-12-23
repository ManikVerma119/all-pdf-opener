-- Safe to run more than once
create table if not exists public.profiles(
  id uuid primary key references auth.users on delete cascade,
  email text, role text not null default 'user', pro_until timestamptz, payment_ref text);
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('user','admin','owner'));
alter table public.profiles enable row level security;

create or replace function public.my_role() returns text language sql stable security definer set search_path='' as
$$ select role from public.profiles where id=auth.uid() $$;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path='' as
$$ select coalesce(public.my_role() in ('admin','owner'),false) $$;
create or replace function public.has_pro() returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from public.profiles where id=auth.uid() and (role in ('admin','owner') or pro_until>now())) $$;

drop policy if exists "read own or admin" on public.profiles;
create policy "read own or admin" on public.profiles for select using (id=auth.uid() or public.is_admin());

create or replace function public.request_pro(ref text) returns void language sql security definer set search_path='' as
$$ update public.profiles set payment_ref=left(ref,60) where id=auth.uid() $$;

-- admins manage normal users; only the owner can change admins
create or replace function public.set_pro(uid uuid, days int) returns void language plpgsql security definer set search_path='' as
$$ begin
  if not public.is_admin() or (public.my_role()<>'owner' and exists(select 1 from public.profiles where id=uid and role<>'user'))
    then raise exception 'Not allowed'; end if;
  update public.profiles set pro_until=case when days>0 then greatest(coalesce(pro_until,now()),now())+make_interval(days=>days) end, payment_ref=null where id=uid;
end $$;
create or replace function public.set_admin(uid uuid, make boolean) returns void language plpgsql security definer set search_path='' as
$$ begin
  if public.my_role() is distinct from 'owner' then raise exception 'Owner only'; end if;
  update public.profiles set role=case when make then 'admin' else 'user' end where id=uid and role<>'owner';
end $$;
create or replace function public.delete_user(uid uuid) returns void language plpgsql security definer set search_path='' as
$$ begin
  if public.my_role() is distinct from 'owner' then raise exception 'Owner only'; end if;
  delete from auth.users where id=uid and not exists(select 1 from public.profiles where id=uid and role='owner');
end $$;

create or replace function public.new_user() returns trigger language plpgsql security definer set search_path='' as
$$ begin insert into public.profiles(id,email) values(new.id,new.email); return new; end $$;
drop trigger if exists on_signup on auth.users;
create trigger on_signup after insert on auth.users for each row execute function public.new_user();
insert into public.profiles(id,email) select id,email from auth.users on conflict do nothing;

update public.profiles set role='owner' where lower(email)='manikverma119@gmail.com';

-- Required: Supabase no longer gives the app access to new tables automatically
grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant execute on function public.my_role(), public.is_admin(), public.has_pro(), public.request_pro(text),
  public.set_pro(uuid,int), public.set_admin(uuid,boolean), public.delete_user(uuid) to authenticated;
notify pgrst, 'reload schema';

-- Result: your row must show role = owner
select email, role from public.profiles where lower(email)='manikverma119@gmail.com';

-- Automatic payments: each Razorpay payment can add days only once
create table if not exists public.payments(
  payment_id text primary key, uid uuid references auth.users on delete set null, days int not null, created_at timestamptz default now());
alter table public.payments enable row level security;
create or replace function public.grant_payment(pid text, user_id uuid, plan_days int) returns void language plpgsql security definer set search_path='' as
$$ begin
  insert into public.payments(payment_id,uid,days) values(pid,user_id,plan_days) on conflict do nothing;
  if found then
    update public.profiles set pro_until=greatest(coalesce(pro_until,now()),now())+make_interval(days=>plan_days), payment_ref=null where id=user_id;
  end if;
end $$;
revoke execute on function public.grant_payment(text,uuid,int) from public, anon, authenticated;
grant execute on function public.grant_payment(text,uuid,int) to service_role;
notify pgrst, 'reload schema';

-- Notifications (uid null = everyone)
create table if not exists public.notifications(
  id bigint generated always as identity primary key, uid uuid references auth.users on delete cascade,
  title text not null, body text not null default '', created_at timestamptz not null default now());
alter table public.notifications enable row level security;
drop policy if exists "read mine" on public.notifications;
create policy "read mine" on public.notifications for select using (uid is null or uid=auth.uid());
grant select on public.notifications to authenticated;

create or replace function public.profile_changed() returns trigger language plpgsql security definer set search_path='' as
$$ begin
  if new.pro_until is distinct from old.pro_until then
    insert into public.notifications(uid,title,body) values(new.id,
      case when new.pro_until is null then 'Pro removed' else 'Pro activated' end,
      case when new.pro_until is null then 'Your account is on the Free plan.' else 'Valid till '||to_char(new.pro_until at time zone 'Asia/Kolkata','DD Mon YYYY') end);
  end if;
  if new.role is distinct from old.role then
    insert into public.notifications(uid,title,body) values(new.id,'Role updated','You are now: '||new.role);
  end if;
  return new;
end $$;
drop trigger if exists on_profile_change on public.profiles;
create trigger on_profile_change after update on public.profiles for each row execute function public.profile_changed();

create or replace function public.payment_received() returns trigger language plpgsql security definer set search_path='' as
$$ begin
  insert into public.notifications(uid,title,body)
    select p.id,'New payment',coalesce((select email from public.profiles where id=new.uid),'A user')||' bought '||new.days||' days' from public.profiles p where p.role='owner';
  return new;
end $$;
drop trigger if exists on_payment on public.payments;
create trigger on_payment after insert on public.payments for each row execute function public.payment_received();

create or replace function public.announce(message text) returns void language plpgsql security definer set search_path='' as
$$ begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  insert into public.notifications(title,body) values('Announcement',left(message,300));
end $$;
grant execute on function public.announce(text) to authenticated;
notify pgrst, 'reload schema';
