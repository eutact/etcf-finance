begin;
-- Configure this hook in Supabase Auth > Hooks > Before User Created.
create function public.finance_before_user_created(event jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
 <<hook_ctx>>
 declare email text:=lower(trim(event->'user'->>'email'));begin
 if email is null or email !~ '@edmontontamilcatholics\.ca$' or not exists(select 1 from public.authorized_users a where a.email=hook_ctx.email and a.active) then return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','This account has not been activated for ETCF Finance.'));end if;return '{}'::jsonb;end;
$$;
-- Defense in depth: authorization is also required if the Auth hook is omitted.
create function public.finance_new_auth_user() returns trigger language plpgsql security definer set search_path='' as $$declare authorized_id uuid;begin
 select id into authorized_id from public.authorized_users where email=lower(new.email) and active;
 if authorized_id is null or lower(new.email) !~ '@edmontontamilcatholics\.ca$' then raise exception 'This account has not been authorized for ETCF Finance.';end if;
 insert into public.profiles(id,authorized_user_id) values(new.id,authorized_id);return new;end;
$$;
create trigger etcf_authorized_auth_user after insert on auth.users for each row execute function public.finance_new_auth_user();
revoke all on function public.finance_before_user_created(jsonb),public.finance_new_auth_user() from public,anon,authenticated;
grant execute on function public.finance_before_user_created(jsonb) to supabase_auth_admin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('finance-invoices','finance-invoices',false,10485760,array['application/pdf','image/png','image/jpeg','image/webp']) on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy finance_invoice_read on storage.objects for select to authenticated using(bucket_id='finance-invoices' and public.finance_role() is not null);
create policy finance_invoice_upload on storage.objects for insert to authenticated with check(bucket_id='finance-invoices' and public.finance_can_write() and name ~ '^invoices/[0-9]{4}/[0-9]{2}/[a-f0-9-]{36}-[a-zA-Z0-9._-]+$');
-- Replacements are new objects. Only unused uploads can be removed by clients;
-- linked evidence cannot be silently overwritten or deleted.
create policy finance_invoice_cleanup on storage.objects for delete to authenticated using(bucket_id='finance-invoices' and public.finance_can_write() and not exists(select 1 from public.invoice_attachments a where a.storage_path=storage.objects.name));
commit;
