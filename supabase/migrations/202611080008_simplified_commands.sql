-- Atomic expense/proof saving and one-step effective rate updates. Existing ledger permissions are retained.
begin;
create or replace function public.finance_command(command jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
 <<request_ctx>>
 declare kind text:=command->>'type';actor jsonb;actor_id uuid;entity_id uuid;period_id uuid;registration_id uuid;schedule_id uuid;batch_id uuid;raw_id uuid;record_id uuid;item jsonb;row_data jsonb;data jsonb;rate_row public.mass_rate_snapshots%rowtype;old_tx public.collection_transactions%rowtype;old_expense public.expenses%rowtype;old_reg public.registrations%rowtype;old_mass public.mass_periods%rowtype;amount bigint;unit_amount bigint;quantity integer;line_sum bigint:=0;payment_sum bigint:=0;fingerprint text;skip_row boolean;imported integer:=0;skipped integer:=0;reviewed integer:=0;totals jsonb;method text;verified_amount bigint;difference bigint:=0;threshold bigint;note text:=coalesce(command->>'reason',command->>'notes','');table_name text;old_schedule public.rate_schedules%rowtype;rates_json jsonb;future_date date;closing_to date;
 begin
 if jsonb_typeof(command)<>'object' or octet_length(command::text)>5242880 then raise exception 'Invalid or oversized finance request.';end if;
 perform pg_advisory_xact_lock(7764801);
 actor:=public.finance_require(case when kind in('login','export') then 'read' when kind in('saveUser','saveSchedule','changeRates','saveCategory','saveSettings','archiveMass') then 'admin' when kind='reopenMass' then 'reopen' else 'write' end);actor_id:=(actor->>'id')::uuid;
 perform set_config('etcf.reason',left(note,2000),true);
 case kind
 when 'login','export' then
  insert into public.audit_logs(actor_id,actor_name,action,entity,entity_id,after_values) values(actor_id,actor->>'name',case when kind='login' then 'Signed in' else 'Export generated' end,coalesce(command->>'entity','user'),coalesce(command->>'entityId',actor_id::text),jsonb_build_object('format',command->>'format','role',actor->>'role'));
 when 'createMass' then
  select id into schedule_id from public.rate_schedules where active and effective_from<=(command->>'date')::date and(effective_to is null or effective_to>=(command->>'date')::date);
  if schedule_id is null then raise exception 'No active rate schedule covers this date. Ask an administrator to add one.';end if;
  insert into public.mass_periods(title,mass_date,location,notes,schedule_id,opening_cash_cents,created_by) values(command->>'title',(command->>'date')::date,command->>'location',coalesce(command->>'notes',''),schedule_id,coalesce((command->>'openingCashCents')::bigint,0),actor_id) returning id into period_id;
  insert into public.mass_rate_snapshots(mass_id,category_id,unit_cents,basis) select period_id,category_id,unit_cents,basis from public.rates where rates.schedule_id=request_ctx.schedule_id;
 when 'updateMass' then
  period_id:=(command->>'id')::uuid;perform public.finance_assert_open(period_id);select * into old_mass from public.mass_periods where id=period_id;
  if command->>'status' not in('draft','open','reconciliation') then raise exception 'Use the reconciliation workflow to close a Mass.';end if;
  if(command->>'date')::date<>old_mass.mass_date then raise exception 'Create a new Mass to change its date and rate snapshot.';end if;
  update public.mass_periods set title=command->>'title',location=command->>'location',notes=coalesce(command->>'notes',''),status=(command->>'status')::public.mass_status where id=period_id;
 when 'saveRegistration' then
  period_id:=(command->>'massId')::uuid;perform public.finance_assert_open(period_id);data:=command->'data';entity_id:=coalesce((command->>'id')::uuid,gen_random_uuid());select * into old_reg from public.registrations where id=entity_id;
  if command->>'id' is not null and old_reg.id is null then raise exception 'Registration not found.';end if;
  if old_reg.id is not null and(old_reg.mass_id<>period_id or length(trim(note))<3) then raise exception 'A correction requires the same Mass and a reason.';end if;
  amount:=public.finance_expected(period_id,(data->>'adults')::int,(data->>'children')::int);
  insert into public.registrations(id,mass_id,name,email,phone,adults,children,interest,intention,notes,expected_cents) values(entity_id,period_id,trim(data->>'name'),lower(trim(coalesce(data->>'email',''))),coalesce(data->>'phone',''),(data->>'adults')::int,(data->>'children')::int,coalesce(data->>'interest',''),coalesce(data->>'intention',''),coalesce(data->>'notes',''),amount) on conflict(id) do update set name=excluded.name,email=excluded.email,phone=excluded.phone,adults=excluded.adults,children=excluded.children,interest=excluded.interest,intention=excluded.intention,notes=excluded.notes,expected_cents=excluded.expected_cents,updated_at=now();
 when 'waive' then
  entity_id:=(command->>'id')::uuid;select mass_id into period_id from public.registrations where id=entity_id;if period_id is null then raise exception 'Registration not found.';end if;perform public.finance_assert_open(period_id);if length(trim(note))<3 then raise exception 'A waiver requires a reason.';end if;update public.registrations set waived=true,waiver_reason=note,updated_at=now() where id=entity_id;
 when 'import' then
  period_id:=(command->>'massId')::uuid;perform public.finance_assert_open(period_id);
  if jsonb_typeof(command->'rows')<>'array' or jsonb_array_length(command->'rows') not between 1 and 5000 then raise exception 'Import between 1 and 5,000 rows.';end if;
  insert into public.import_batches(mass_id,source,created_by) values(period_id,left(command->>'source',1000),actor_id) returning id into batch_id;
  for row_data in select value from jsonb_array_elements(command->'rows') loop
   fingerprint:=row_data->>'fingerprint';skip_row:=coalesce((row_data->>'skip')::boolean,false) or exists(select 1 from public.import_rows r join public.import_batches b on b.id=r.batch_id where b.mass_id=period_id and r.fingerprint=request_ctx.fingerprint and r.status='imported');
   if jsonb_typeof(row_data->'raw')<>'object' or(select count(*) from jsonb_object_keys(row_data->'raw'))>60 then raise exception 'The source row is invalid.';end if;
   insert into public.import_rows(batch_id,row_number,raw_values,fingerprint,status) values(batch_id,(row_data->>'rowNumber')::int,row_data->'raw',fingerprint,case when skip_row then 'skipped' else 'imported' end) returning id into raw_id;
   if jsonb_array_length(coalesce(row_data->'errors','[]'::jsonb))>0 then reviewed:=reviewed+1;end if;
   if skip_row then skipped:=skipped+1;else
    if jsonb_array_length(coalesce(row_data->'errors','[]'::jsonb))>0 then raise exception 'Correct invalid registration rows before including them.';end if;
    insert into public.registrations(mass_id,name,email,phone,adults,children,interest,intention,notes,expected_cents,raw_row_id) values(period_id,trim(row_data->>'name'),lower(trim(coalesce(row_data->>'email',''))),coalesce(row_data->>'phone',''),(row_data->>'adults')::int,(row_data->>'children')::int,coalesce(row_data->>'interest',''),coalesce(row_data->>'intention',''),coalesce(row_data->>'notes',''),public.finance_expected(period_id,(row_data->>'adults')::int,(row_data->>'children')::int),raw_id);imported:=imported+1;
   end if;
  end loop;update public.import_batches set imported=request_ctx.imported,skipped=request_ctx.skipped,review=reviewed where id=batch_id;
 when 'saveCollection' then
  period_id:=(command->>'massId')::uuid;entity_id:=coalesce((command->>'id')::uuid,(command->>'requestId')::uuid,gen_random_uuid());select * into old_tx from public.collection_transactions where id=entity_id;
  if command->>'id' is null and old_tx.id is not null then if old_tx.created_by=actor_id and old_tx.request_payload=(command-'requestId'-'reason'-'id') then return public.finance_snapshot();else raise exception 'This payment request was already used. Start a new collection for a different payment.';end if;end if;
  perform public.finance_assert_open(period_id);registration_id:=(command->>'registrationId')::uuid;
  if jsonb_typeof(command->'lines')<>'array' or jsonb_array_length(command->'lines') not between 1 and 20 or jsonb_typeof(command->'payments')<>'array' or jsonb_array_length(command->'payments') not between 1 and 5 then raise exception 'Add collection lines and valid payment methods.';end if;
  entity_id:=coalesce((command->>'id')::uuid,(command->>'requestId')::uuid,entity_id,gen_random_uuid());select * into old_tx from public.collection_transactions where id=entity_id;
  if command->>'id' is not null and old_tx.id is null then raise exception 'Collection not found.';end if;
  if old_tx.id is not null then if old_tx.mass_id<>period_id or old_tx.status='void' or length(trim(note))<3 then raise exception 'This correction needs an open Mass and a reason.';end if;update public.collection_transactions set registration_id=request_ctx.registration_id,transaction_date=(command->>'date')::date,notes=coalesce(command->>'notes',''),updated_at=now() where id=entity_id;delete from public.collection_line_items where transaction_id=entity_id;delete from public.payment_records where transaction_id=entity_id;
  else insert into public.collection_transactions(id,mass_id,registration_id,transaction_date,notes,created_by,request_payload) values(entity_id,period_id,registration_id,(command->>'date')::date,coalesce(command->>'notes',''),actor_id,command-'requestId'-'reason'-'id');end if;
  for item in select value from jsonb_array_elements(command->'lines') loop
   if not exists(select 1 from public.revenue_categories where id=item->>'categoryId' and active) then raise exception 'Choose an active revenue category.';end if;
   amount:=(item->>'amountCents')::bigint;unit_amount:=(item->>'unitCents')::bigint;quantity:=(item->>'quantity')::int;
   if public.finance_calculate_cents(item->>'expression')<>amount then raise exception 'The amount does not match its calculation.';end if;
   select * into rate_row from public.mass_rate_snapshots where mass_id=period_id and category_id=item->>'categoryId';
   if((rate_row.mass_id is not null and rate_row.basis<>'manual' and(rate_row.unit_cents<>unit_amount or amount<>quantity*unit_amount))or(rate_row.mass_id is null and amount<>quantity*unit_amount)) and length(trim(coalesce(item->>'overrideReason','')))<3 then raise exception 'Add a reason for a partial payment or rate override.';end if;
   perform set_config('etcf.reason',left(concat_ws('; ',nullif(note,''),nullif(item->>'overrideReason','')),2000),true);
   insert into public.collection_line_items(transaction_id,category_id,quantity,unit_cents,amount_cents,expression,override_reason) values(entity_id,item->>'categoryId',quantity,unit_amount,amount,item->>'expression',coalesce(item->>'overrideReason',''));line_sum:=line_sum+amount;
  end loop;
  for item in select value from jsonb_array_elements(command->'payments') loop amount:=(item->>'amountCents')::bigint;insert into public.payment_records(transaction_id,method,amount_cents,reference) values(entity_id,(item->>'method')::public.payment_method,amount,coalesce(item->>'reference',''));payment_sum:=payment_sum+amount;end loop;
  if line_sum<>payment_sum or line_sum not between 1 and 100000000 then raise exception 'Split payments must equal the collection total.';end if;
 when 'voidCollection' then
  entity_id:=(command->>'id')::uuid;select * into old_tx from public.collection_transactions where id=entity_id;if old_tx.id is null or old_tx.status='void' then raise exception 'This collection is already void or unavailable.';end if;perform public.finance_assert_open(old_tx.mass_id);if length(trim(note))<3 then raise exception 'Voiding a collection requires a reason.';end if;update public.collection_transactions set status='void',void_reason=note,updated_at=now() where id=entity_id;
 when 'saveExpense' then
  data:=command->'data';period_id:=(data->>'massId')::uuid;if period_id is not null then perform public.finance_assert_open(period_id);end if;entity_id:=coalesce((command->>'id')::uuid,gen_random_uuid());select * into old_expense from public.expenses where id=entity_id;
  if old_expense.id is not null then if old_expense.mass_id is not null then perform public.finance_assert_open(old_expense.mass_id);end if;if old_expense.status='void' then raise exception 'A void expense cannot be edited.';end if;end if;
  if(old_expense.id is not null or data->>'status'='void') and length(trim(note))<3 then raise exception 'A correction or void requires a reason.';end if;
  if not exists(select 1 from public.expense_categories where id=data->>'categoryId' and active) then raise exception 'Choose an active expense category.';end if;
  insert into public.expenses(id,mass_id,expense_date,vendor,description,category_id,amount_cents,tax_cents,method,invoice_number,notes,status,created_by) values(entity_id,period_id,(data->>'date')::date,trim(data->>'vendor'),trim(data->>'description'),data->>'categoryId',(data->>'amountCents')::bigint,(data->>'taxCents')::bigint,(data->>'method')::public.payment_method,coalesce(data->>'invoiceNumber',''),coalesce(data->>'notes',''),data->>'status',actor_id) on conflict(id) do update set mass_id=excluded.mass_id,expense_date=excluded.expense_date,vendor=excluded.vendor,description=excluded.description,category_id=excluded.category_id,amount_cents=excluded.amount_cents,tax_cents=excluded.tax_cents,method=excluded.method,invoice_number=excluded.invoice_number,notes=excluded.notes,status=excluded.status,updated_at=now();
  if jsonb_typeof(coalesce(command->'attachments','[]'::jsonb))<>'array' or jsonb_array_length(coalesce(command->'attachments','[]'::jsonb))>10 then raise exception 'Attach at most 10 proof files.';end if;
  for item in select * from jsonb_array_elements(coalesce(command->'attachments','[]'::jsonb)) loop
   if(item->>'expenseId')::uuid<>entity_id or data->>'status'='void' then raise exception 'Receipt does not belong to an active expense.';end if;
   if exists(select 1 from public.invoice_attachments a where a.id=(item->>'id')::uuid and(a.expense_id<>entity_id or a.storage_path<>item->>'path')) then raise exception 'Receipt reference already used.';end if;
   insert into public.invoice_attachments(id,expense_id,storage_path,filename,mime,size_bytes,sha256,created_by) values((item->>'id')::uuid,entity_id,item->>'path',item->>'filename',item->>'mime',(item->>'size')::bigint,item->>'hash',actor_id) on conflict(id) do nothing;
  end loop;
 when 'attach' then
  data:=command->'data';entity_id:=(data->>'expenseId')::uuid;select * into old_expense from public.expenses where id=entity_id;if old_expense.id is null or old_expense.status='void' then raise exception 'Save an active expense before attaching a receipt.';end if;if old_expense.mass_id is not null then perform public.finance_assert_open(old_expense.mass_id);end if;
  insert into public.invoice_attachments(id,expense_id,storage_path,filename,mime,size_bytes,sha256,created_by) values((data->>'id')::uuid,entity_id,data->>'path',data->>'filename',data->>'mime',(data->>'size')::bigint,data->>'hash',actor_id);
 when 'closeMass' then
  period_id:=(command->>'massId')::uuid;perform public.finance_assert_open(period_id);if(select status from public.mass_periods where id=period_id)='draft' then raise exception 'Open the Mass before reconciling it.';end if;
  if jsonb_typeof(command->'verified')<>'object' or(select count(*) from jsonb_object_keys(command->'verified'))<>5 then raise exception 'Verify every payment method.';end if;
  totals:=public.finance_method_totals(period_id);select material_difference_cents into threshold from public.application_settings where id;
  foreach method in array array['Cash','Interac e-Transfer','Cheque','Card','Other'] loop
   verified_amount:=(command->'verified'->>method)::bigint;if verified_amount is null or verified_amount not between 0 and 100000000 then raise exception 'Enter a valid verified amount for every method.';end if;
   if verified_amount<>(totals->>method)::bigint and abs(verified_amount-(totals->>method)::bigint)>=threshold and length(trim(coalesce(command->>'notes','')))<3 then raise exception 'Explain each material reconciliation difference.';end if;difference:=difference+verified_amount-(totals->>method)::bigint;
  end loop;
  insert into public.reconciliations(mass_id,totals,verified,difference_cents,notes,created_by) values(period_id,totals,command->'verified',difference,coalesce(command->>'notes',''),actor_id);
  update public.mass_periods set status='closed',closed_at=now(),closed_by=actor_id where id=period_id;
 when 'reopenMass' then
  period_id:=(command->>'massId')::uuid;if length(trim(note))<3 then raise exception 'Reopening requires a reason.';end if;
  if not exists(select 1 from public.mass_periods where id=period_id and status='closed') then raise exception 'Only a closed Mass can be reopened.';end if;
  update public.mass_periods set status='open',closed_at=null,closed_by=null where id=period_id;update public.reconciliations set reopened_at=now() where mass_id=period_id and reopened_at is null;
 when 'archiveMass' then
  period_id:=(command->>'massId')::uuid;if length(trim(note))<3 then raise exception 'Archiving requires a reason.';end if;if not exists(select 1 from public.mass_periods where id=period_id and status='closed') then raise exception 'Only a closed Mass can be archived.';end if;update public.mass_periods set status='archived' where id=period_id;
 when 'changeRates' then
  if command->>'offeringCents' !~ '^[0-9]+$' or command->>'intentionCents' !~ '^[0-9]+$' then raise exception 'Use nonnegative whole cents for rates.';end if;
  select * into old_schedule from public.rate_schedules where active and effective_from<=(command->>'effectiveFrom')::date and(effective_to is null or effective_to>=(command->>'effectiveFrom')::date);
  select min(effective_from) into future_date from public.rate_schedules where active and effective_from>(command->>'effectiveFrom')::date;
  closing_to:=coalesce(old_schedule.effective_to,future_date-1);
  select coalesce(jsonb_agg(jsonb_build_object('categoryId',r.category_id,'unitCents',r.unit_cents,'basis',r.basis)),'[]'::jsonb) into rates_json from public.rates r where r.schedule_id=old_schedule.id and r.category_id not in('mass-offering','mass-intention');
  rates_json:=rates_json||jsonb_build_array(jsonb_build_object('categoryId','mass-offering','unitCents',(command->>'offeringCents')::bigint,'basis','person'),jsonb_build_object('categoryId','mass-intention','unitCents',(command->>'intentionCents')::bigint,'basis','flat'));
  if old_schedule.id is not null and old_schedule.effective_from<(command->>'effectiveFrom')::date then
   select jsonb_build_object('id',old_schedule.id,'name',old_schedule.name,'from',old_schedule.effective_from,'to',(command->>'effectiveFrom')::date-1,'active',true,'rates',coalesce(jsonb_agg(jsonb_build_object('categoryId',r.category_id,'unitCents',r.unit_cents,'basis',r.basis)),'[]'::jsonb)) into data from public.rates r where r.schedule_id=old_schedule.id;
   perform public.finance_command(jsonb_build_object('type','saveSchedule','data',data));
  end if;
  data:=jsonb_build_object('id',case when old_schedule.effective_from=(command->>'effectiveFrom')::date then old_schedule.id else gen_random_uuid() end,'name','Rates from '||(command->>'effectiveFrom'),'from',command->>'effectiveFrom','to',closing_to,'active',true,'rates',rates_json);
  perform public.finance_command(jsonb_build_object('type','saveSchedule','data',data));
 when 'saveSchedule' then
  data:=command->'data';entity_id:=(data->>'id')::uuid;if jsonb_array_length(data->'rates')<1 then raise exception 'Add at least one rate.';end if;
  insert into public.rate_schedules(id,name,effective_from,effective_to,active,created_by) values(entity_id,trim(data->>'name'),(data->>'from')::date,(data->>'to')::date,(data->>'active')::boolean,actor_id) on conflict(id) do update set name=excluded.name,effective_from=excluded.effective_from,effective_to=excluded.effective_to,active=excluded.active;
  delete from public.rates where rates.schedule_id=entity_id;
  for item in select value from jsonb_array_elements(data->'rates') loop
   if not exists(select 1 from public.revenue_categories where id=item->>'categoryId' and active) then raise exception 'Choose active revenue categories.';end if;
   insert into public.rates(schedule_id,category_id,unit_cents,basis) values(entity_id,item->>'categoryId',(item->>'unitCents')::bigint,(item->>'basis')::public.unit_basis);
  end loop;
 when 'saveCategory' then
  data:=command->'data';table_name:=case data->>'type' when 'revenue' then 'revenue_categories' when 'expense' then 'expense_categories' else null end;if table_name is null then raise exception 'Choose a revenue or expense category.';end if;
  execute format('insert into public.%I(id,name,active) values($1,$2,$3) on conflict(id) do update set name=excluded.name,active=excluded.active',table_name) using data->>'id',trim(data->>'name'),(data->>'active')::boolean;
 when 'saveUser' then
  data:=command->'data';entity_id:=(data->>'id')::uuid;
  if entity_id=actor_id and(not(data->>'active')::boolean or lower(trim(data->>'email'))<>actor->>'email') then raise exception 'Ask another administrator to deactivate your account or change its email.';end if;
  insert into public.authorized_users(id,email,full_name,role,active,can_reopen) values(entity_id,lower(trim(data->>'email')),trim(data->>'name'),(data->>'role')::public.finance_role,(data->>'active')::boolean,coalesce((data->>'canReopen')::boolean,false)) on conflict(id) do update set email=excluded.email,full_name=excluded.full_name,role=excluded.role,active=excluded.active,can_reopen=excluded.can_reopen,updated_at=now();
 when 'saveSettings' then
  data:=command->'data';if not exists(select 1 from public.revenue_categories where id=data->>'defaultCategoryId' and active) then raise exception 'Choose an active default collection category.';end if;
  update public.application_settings set organization=trim(data->>'organization'),currency=data->>'currency',timezone=data->>'timezone',fiscal_start_month=(data->>'fiscalStartMonth')::int,default_category_id=data->>'defaultCategoryId',material_difference_cents=(data->>'materialDifferenceCents')::bigint where id;
 else raise exception 'Unknown finance operation.';
 end case;
 return public.finance_snapshot();
 end;
$$;
revoke all on function public.finance_command(jsonb) from public,anon;
grant execute on function public.finance_command(jsonb) to authenticated;
commit;
