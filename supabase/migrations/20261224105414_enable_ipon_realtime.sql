-- Existing Ipon projects already have a private ledger and owner-only RLS.
-- Add its change notifications without changing any grants or policies.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public' and tablename = 'ipon_ledgers'
  ) then
    alter publication supabase_realtime add table public.ipon_ledgers;
  end if;
end $$;
