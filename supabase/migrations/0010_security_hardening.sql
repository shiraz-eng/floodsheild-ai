-- 0010: Phase 11 security hardening (LOCAL ONLY until approved for the dev project).
-- Finding SEC-DB-01 (LOW, hardening): three trigger functions kept the default PUBLIC EXECUTE privilege, so anon and authenticated
-- roles could hold EXECUTE on them. Trigger functions cannot be invoked as ordinary RPC and are not exposed by the API, but
-- least privilege says nobody needs to execute them directly; firing a trigger does not require the caller to hold EXECUTE.
revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.guard_verification() from public, anon, authenticated;
revoke execute on function public.guard_help_request_status() from public, anon, authenticated;
