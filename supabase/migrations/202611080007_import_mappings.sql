begin;
create table public.import_mappings(signature text primary key,headers jsonb not null,mapping jsonb not null,updated_by uuid references public.authorized_users(id) not null,updated_at timestamptz not null default now(),check(jsonb_typeof(headers)='array' and jsonb_array_length(headers) between 1 and 60),check(jsonb_typeof(mapping)='object'));
alter table public.import_mappings enable row level security;
revoke all on public.import_mappings from public,anon,authenticated;
grant select on public.import_mappings to authenticated;
create policy mapping_read on public.import_mappings for select to authenticated using(public.finance_can_write());
create trigger audit_change after insert or update on public.import_mappings for each row execute function public.finance_audit_row();
create function public.finance_import_mapping(source_headers jsonb,saved_mapping jsonb default null) returns jsonb language plpgsql security definer set search_path='' as $$
 <<mapping_ctx>>
 declare actor jsonb:=public.finance_require('write');signature text;field text;value text;stored jsonb;begin
 if jsonb_typeof(source_headers)<>'array' or jsonb_array_length(source_headers) not between 1 and 60 or octet_length(source_headers::text)>20000 then raise exception 'Invalid import headings.';end if;
 if exists(select 1 from jsonb_array_elements(source_headers) h where jsonb_typeof(h)<>'string') or(select count(*) from jsonb_array_elements_text(source_headers))<>(select count(distinct h) from jsonb_array_elements_text(source_headers) h) then raise exception 'Use unique column headings.';end if;
 signature:=md5(source_headers::text);
 if saved_mapping is not null then
  if jsonb_typeof(saved_mapping)<>'object' or coalesce(saved_mapping->>'name','')='' or coalesce(saved_mapping->>'adults','')='' or octet_length(saved_mapping::text)>20000 then raise exception 'Match the name and adult-count columns.';end if;
  for field,value in select e.key,e.value from jsonb_each_text(saved_mapping) e loop
   if field not in('name','email','phone','adults','children','interest','intention') or(value<>'' and not source_headers ? value) then raise exception 'A mapped column is missing or invalid.';end if;
  end loop;
  insert into public.import_mappings(signature,headers,mapping,updated_by) values(mapping_ctx.signature,source_headers,saved_mapping,(actor->>'id')::uuid) on conflict on constraint import_mappings_pkey do update set headers=excluded.headers,mapping=excluded.mapping,updated_by=excluded.updated_by,updated_at=now();
 end if;
 select m.mapping into stored from public.import_mappings m where m.signature=md5(source_headers::text);
 return jsonb_build_object('mapping',stored,'hasSaved',exists(select 1 from public.import_mappings));end;
$$;
revoke all on function public.finance_import_mapping(jsonb,jsonb) from public,anon;
grant execute on function public.finance_import_mapping(jsonb,jsonb) to authenticated;
commit;
