-- Address Supabase security advisor warnings from 0001.
alter function public.guard_verification() set search_path = public;

-- current_app_role() is used by RLS policies (run as authenticated); anon has no need for it.
revoke execute on function public.current_app_role() from public, anon;
grant execute on function public.current_app_role() to authenticated;
