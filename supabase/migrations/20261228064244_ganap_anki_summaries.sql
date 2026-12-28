-- Only the public invoker functions are exposed by the Data API.
-- One revocable, upload-only capability per user. No ledger access or shared credentials.
create schema ganap_anki;
revoke all on schema ganap_anki from public, anon, authenticated;
grant usage on schema ganap_anki to authenticated, anon;
create table ganap_anki.snapshots (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 token_hash bytea not null unique check (octet_length(token_hash)=32),
 summary jsonb,
 updated_at timestamptz,
 constraint valid_payload check (summary is null or (
  jsonb_typeof(summary)='object' and summary ?& array['format','through','rows']
  and summary->>'format'='ganap-anki-1' and jsonb_typeof(summary->'rows')='array'
  and jsonb_array_length(summary->'rows')<=10000 and octet_length(summary::text)<=2000000
 ))
);
alter table ganap_anki.snapshots enable row level security;
revoke all on ganap_anki.snapshots from public, anon, authenticated;
grant select, insert(owner_id,token_hash), update(token_hash), delete on ganap_anki.snapshots to authenticated;
grant update(summary,updated_at) on ganap_anki.snapshots to anon;
create policy owner_control on ganap_anki.snapshots for all to authenticated
 using (owner_id=(select auth.uid())) with check (owner_id=(select auth.uid()));
-- The upload role has no SELECT permission. Match the capability with a transaction-local setting.
create policy paired_upload on ganap_anki.snapshots for update to anon
 using (token_hash=(select decode(nullif(current_setting('ganap_anki.digest',true),''),'hex')))
 with check (token_hash=(select decode(nullif(current_setting('ganap_anki.digest',true),''),'hex')));

create function public.ganap_anki_pair(code text) returns boolean
 language plpgsql security invoker set search_path = '' as $$
begin
 if auth.uid() is null or code is null or code !~ '^[0-9a-f]{64}$' then return false; end if;
 insert into ganap_anki.snapshots(owner_id,token_hash)
 values (auth.uid(),sha256(convert_to(code,'UTF8')))
 on conflict (owner_id) do update set token_hash=excluded.token_hash;
 return true;
end; $$;

create function public.ganap_anki_remove() returns boolean
 language plpgsql security invoker set search_path = '' as $$
begin
 delete from ganap_anki.snapshots where owner_id=auth.uid();
 return true;
end; $$;

create function public.ganap_anki_read(known text default '') returns jsonb
 language sql stable security invoker set search_path = '' as $$
 select coalesce((select jsonb_build_object('paired',true,'stamp',updated_at,
  'data',case when known is distinct from updated_at::text then summary end,
  'revision',updated_at::text)
  from ganap_anki.snapshots where owner_id=auth.uid()),'{"paired":false}'::jsonb);
$$;

create function public.ganap_anki_upload(code text, payload jsonb) returns boolean
 language plpgsql security invoker set search_path = '' as $$
begin
 if code is null or code !~ '^[0-9a-f]{64}$' or payload is null or
    payload->>'format' is distinct from 'ganap-anki-1' or
    jsonb_typeof(payload->'rows') is distinct from 'array' then return false; end if;
 perform set_config('ganap_anki.digest',encode(sha256(convert_to(code,'UTF8')),'hex'),true);
 -- No SELECT grant for uploader. Only the RLS-matched row can be affected.
 update ganap_anki.snapshots set summary=payload, updated_at=clock_timestamp() where true;
 return found;
end; $$;
revoke all on function public.ganap_anki_pair(text),public.ganap_anki_remove(),
 public.ganap_anki_read(text),public.ganap_anki_upload(text,jsonb) from public, anon, authenticated;
grant execute on function public.ganap_anki_pair(text),public.ganap_anki_remove(),
 public.ganap_anki_read(text) to authenticated;
grant execute on function public.ganap_anki_upload(text,jsonb) to anon;
