begin;
create function public.finance_current_user() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',a.id,'name',a.full_name,'email',a.email,'role',a.role,'active',a.active,'canReopen',a.can_reopen,'lastLogin',coalesce(u.last_sign_in_at,a.last_login))
 from public.authorized_users a join auth.users u on u.id=(select auth.uid()) and lower(u.email)=a.email
 where a.active and u.email_confirmed_at is not null and a.email ~ '@edmontontamilcatholics\.ca$';
$$;
create function public.finance_role() returns text language sql stable security definer set search_path='' as $$ select public.finance_current_user()->>'role'; $$;
create function public.finance_can_write() returns boolean language sql stable security definer set search_path='' as $$ select coalesce(public.finance_role() in('admin','manager'),false); $$;
create function public.finance_require(required text) returns jsonb language plpgsql stable security definer set search_path='' as $$
 declare actor jsonb:=public.finance_current_user(); begin
 if actor is null then raise exception 'This account is not authorized for ETCF Finance.' using errcode='42501';end if;
 if required='admin' and actor->>'role'<>'admin' or required='write' and actor->>'role' not in('admin','manager') or required='reopen' and not(actor->>'role'='admin' or actor->>'role'='manager' and(actor->>'canReopen')::boolean) then raise exception 'Your role does not permit this action.' using errcode='42501';end if;return actor;end;
$$;
create function public.finance_assert_open(period_id uuid) returns void language plpgsql security definer set search_path='' as $$
 declare s public.mass_status;begin select status into s from public.mass_periods where id=period_id for update;if not found then raise exception 'Mass period not found.';end if;if s in('closed','archived') then raise exception 'This Mass is closed. An authorized user must reopen it before editing.' using errcode='42501';end if;end;
$$;
create function public.finance_guard_closed() returns trigger language plpgsql security definer set search_path='' as $$
 declare period_id uuid;old_period uuid;parent uuid;begin
 if tg_table_name in('registrations','import_batches','mass_rate_snapshots','collection_transactions','expenses') then
  if tg_op<>'DELETE' then period_id:=(to_jsonb(new)->>'mass_id')::uuid;end if;
  if tg_op<>'INSERT' then old_period:=(to_jsonb(old)->>'mass_id')::uuid;end if;
 elsif tg_table_name in('collection_line_items','payment_records') then
  parent:=coalesce((to_jsonb(new)->>'transaction_id')::uuid,(to_jsonb(old)->>'transaction_id')::uuid);select mass_id into period_id from public.collection_transactions where id=parent;
 elsif tg_table_name='invoice_attachments' then
  parent:=coalesce((to_jsonb(new)->>'expense_id')::uuid,(to_jsonb(old)->>'expense_id')::uuid);select mass_id into period_id from public.expenses where id=parent;
 end if;
 if period_id is not null then perform public.finance_assert_open(period_id);end if;if old_period is not null and old_period is distinct from period_id then perform public.finance_assert_open(old_period);end if;return case when tg_op='DELETE' then old else new end;end;
$$;
create function public.finance_guard_mass() returns trigger language plpgsql security definer set search_path='' as $$begin
 if new.mass_date<>old.mass_date or new.schedule_id<>old.schedule_id then raise exception 'A Mass date and rate snapshot cannot be changed. Create a new period.';end if;
 if old.status='archived' then raise exception 'Archived Mass periods are immutable.';end if;
 if old.status='closed' then
  perform public.finance_require(case when new.status='archived' then 'admin' else 'reopen' end);
  if new.status not in('open','archived') or new.title<>old.title or new.location<>old.location or new.notes<>old.notes or new.opening_cash_cents<>old.opening_cash_cents then raise exception 'Reopen the period before changing its records.';end if;
  if length(coalesce(current_setting('etcf.reason',true),''))<3 then raise exception 'Add a reason for reopening or archiving.';end if;
 end if;new.updated_at:=now();return new;end;
$$;
create trigger guard_mass_update before update on public.mass_periods for each row execute function public.finance_guard_mass();
create function public.finance_guard_final_admin() returns trigger language plpgsql security definer set search_path='' as $$begin
 perform pg_advisory_xact_lock(7764802);
 if old.role='admin' and old.active and(tg_op='DELETE' or not new.active or new.role<>'admin') and(select count(*) from public.authorized_users where role='admin' and active and id<>old.id)=0 then raise exception 'Keep at least one active administrator.';end if;return case when tg_op='DELETE' then old else new end;end;
$$;
create trigger guard_final_admin before update or delete on public.authorized_users for each row execute function public.finance_guard_final_admin();
create function public.finance_audit_row() returns trigger language plpgsql security definer set search_path='' as $$
 declare actor jsonb:=public.finance_current_user();before_row jsonb;after_row jsonb;entity_id text;begin
 if tg_op<>'INSERT' then before_row:=to_jsonb(old);end if;if tg_op<>'DELETE' then after_row:=to_jsonb(new);end if;entity_id:=coalesce(after_row->>'id',before_row->>'id',after_row->>'mass_id',before_row->>'mass_id','organization');
 insert into public.audit_logs(actor_id,actor_name,action,entity,entity_id,before_values,after_values,reason) values((actor->>'id')::uuid,coalesce(actor->>'name','System'),tg_table_name||' '||lower(tg_op),tg_table_name,entity_id,before_row,after_row,coalesce(current_setting('etcf.reason',true),''));return case when tg_op='DELETE' then old else new end;end;
$$;
create function public.finance_immutable() returns trigger language plpgsql as $$begin raise exception 'Source imports and audit history are immutable.';end;$$;
create trigger immutable_imports before update or delete on public.import_rows for each row execute function public.finance_immutable();
create trigger immutable_audit before update or delete on public.audit_logs for each row execute function public.finance_immutable();
do $$declare tab text;begin
 foreach tab in array array['registrations','import_batches','mass_rate_snapshots','collection_transactions','collection_line_items','payment_records','expenses','invoice_attachments'] loop execute format('create trigger guard_period before insert or update or delete on public.%I for each row execute function public.finance_guard_closed()',tab);end loop;
 foreach tab in array array['authorized_users','rate_schedules','rates','mass_periods','registrations','import_batches','collection_transactions','collection_line_items','payment_records','expenses','invoice_attachments','reconciliations','application_settings','revenue_categories','expense_categories'] loop execute format('create trigger audit_change after insert or update or delete on public.%I for each row execute function public.finance_audit_row()',tab);end loop;
 foreach tab in array array['authorized_users','profiles','revenue_categories','expense_categories','rate_schedules','rates','mass_periods','mass_rate_snapshots','import_batches','import_rows','registrations','collection_transactions','collection_line_items','payment_records','expenses','invoice_attachments','reconciliations','audit_logs','application_settings'] loop
  execute format('alter table public.%I enable row level security',tab);execute format('revoke all on public.%I from anon,authenticated',tab);execute format('grant select on public.%I to authenticated',tab);
  if tab='authorized_users' then execute 'create policy finance_read on public.authorized_users for select to authenticated using(public.finance_role()=''admin'' or id=(public.finance_current_user()->>''id'')::uuid)';
  elsif tab in('audit_logs','import_rows','import_batches') then execute format('create policy finance_read on public.%I for select to authenticated using(public.finance_role() in(''admin'',''manager''))',tab);
  else execute format('create policy finance_read on public.%I for select to authenticated using(public.finance_role() is not null)',tab);end if;
 end loop;
end;$$;
revoke all on sequence public.collection_reference_seq,public.expense_reference_seq from public,anon,authenticated;
revoke all on function public.finance_current_user(),public.finance_role(),public.finance_can_write(),public.finance_require(text),public.finance_assert_open(uuid),public.finance_guard_closed(),public.finance_guard_mass(),public.finance_guard_final_admin(),public.finance_audit_row(),public.finance_immutable() from public,anon,authenticated;
grant execute on function public.finance_current_user(),public.finance_role(),public.finance_can_write() to authenticated;
commit;
