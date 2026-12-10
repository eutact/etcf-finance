begin;
-- A bounded Pratt parser. It operates on integer numerator/denominator pairs;
-- no SQL expression evaluation, dynamic SQL, JavaScript eval or floats are used.
create function public.finance_parse_math(tokens text[],start_at integer,min_precedence integer,depth integer) returns jsonb language plpgsql immutable set search_path='' as $$
 declare position integer:=start_at;token text:=tokens[start_at];n numeric;d numeric;y jsonb;yn numeric;yd numeric;operator text;precedence integer;fraction text;
 begin
 if depth>12 then raise exception 'Use fewer nested parentheses.';end if;
 if token in('+','-') then y:=public.finance_parse_math(tokens,position+1,3,depth+1);n:=(y->>'n')::numeric;d:=(y->>'d')::numeric;position:=(y->>'next')::int;if token='-' then n:=-n;end if;
 elsif token='(' then y:=public.finance_parse_math(tokens,position+1,0,depth+1);n:=(y->>'n')::numeric;d:=(y->>'d')::numeric;position:=(y->>'next')::int;if tokens[position] is distinct from ')' then raise exception 'Check the closing parentheses.';end if;position:=position+1;
 elsif token ~ '^(\d+(\.\d{1,6})?|\.\d{1,6})$' then fraction:=split_part(token,'.',2);n:=replace(token,'.','')::numeric;d:=power(10::numeric,length(fraction));position:=position+1;
 else raise exception 'A number is missing from the calculation.';end if;
 loop
 operator:=tokens[position];precedence:=case when operator in('+','-') then 1 when operator in('*','/') then 2 else -1 end;exit when precedence<min_precedence;
 y:=public.finance_parse_math(tokens,position+1,precedence+1,depth+1);yn:=(y->>'n')::numeric;yd:=(y->>'d')::numeric;position:=(y->>'next')::int;
 if operator='+' then n:=n*yd+yn*d;d:=d*yd;
 elsif operator='-' then n:=n*yd-yn*d;d:=d*yd;
 elsif operator='*' then n:=n*yn;d:=d*yd;
 else if yn=0 then raise exception 'A calculation cannot divide by zero.';end if;n:=n*yd;d:=d*yn;end if;
 if d<0 then d:=-d;n:=-n;end if;if abs(n)>power(10::numeric,50) or d>power(10::numeric,50) then raise exception 'This calculation is too large.';end if;
 end loop;return jsonb_build_object('n',n::text,'d',d::text,'next',position);end;
$$;
create function public.finance_calculate_cents(expression text) returns bigint language plpgsql immutable set search_path='' as $$
 declare tokens text[];value jsonb;n numeric;d numeric;cents numeric;begin
 if expression is null or length(trim(expression)) not between 1 and 120 then raise exception 'Enter a short monetary calculation.';end if;
 select array_agg(m[1]) into tokens from regexp_matches(expression,'(\d+(?:\.\d{1,6})?|\.\d{1,6}|[()+*/-])','g') m;
 if tokens is null or cardinality(tokens)>64 or array_to_string(tokens,'')<>regexp_replace(expression,'\s','','g') then raise exception 'Use numbers, +, -, *, / and parentheses only.';end if;
 value:=public.finance_parse_math(tokens,1,0,0);if(value->>'next')::int<>cardinality(tokens)+1 then raise exception 'Check the calculation and parentheses.';end if;
 n:=(value->>'n')::numeric;d:=(value->>'d')::numeric;if n<0 then raise exception 'Enter a positive amount; use a void or correction for reversals.';end if;
 cents:=div(n*200+d,d*2);if cents>100000000 then raise exception 'The maximum supported amount is CAD 1,000,000.';end if;return cents::bigint;end;
$$;
create function public.finance_check_collection_balance() returns trigger language plpgsql security definer set search_path='' as $$
 declare tx_id uuid;line_total bigint;paid_total bigint;begin
 if tg_table_name='collection_transactions' then tx_id:=coalesce(new.id,old.id);else tx_id:=coalesce(new.transaction_id,old.transaction_id);end if;
 if exists(select 1 from public.collection_transactions where id=tx_id) then
 select coalesce(sum(amount_cents),0) into line_total from public.collection_line_items where transaction_id=tx_id;
 select coalesce(sum(amount_cents),0) into paid_total from public.payment_records where transaction_id=tx_id;
 if line_total<>paid_total or line_total<1 or line_total>100000000 then raise exception 'Collection line items and split payments must balance exactly.';end if;end if;return null;end;
$$;
create constraint trigger balance_collection after insert or update or delete on public.collection_transactions deferrable initially deferred for each row execute function public.finance_check_collection_balance();
create constraint trigger balance_lines after insert or update or delete on public.collection_line_items deferrable initially deferred for each row execute function public.finance_check_collection_balance();
create constraint trigger balance_payments after insert or update or delete on public.payment_records deferrable initially deferred for each row execute function public.finance_check_collection_balance();
create trigger immutable_rate_snapshot before update or delete on public.mass_rate_snapshots for each row execute function public.finance_immutable();
create function public.finance_expected(period_id uuid,adults integer,children integer) returns bigint language sql stable security definer set search_path='' as $$select coalesce((select unit_cents*case basis when 'person' then adults+children when 'manual' then 0 else 1 end from public.mass_rate_snapshots where mass_id=period_id and category_id='mass-offering'),0);$$;
create function public.finance_method_totals(period_id uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_object_agg(method::text,coalesce((select sum(p.amount_cents) from public.payment_records p join public.collection_transactions t on t.id=p.transaction_id where t.mass_id=period_id and t.status='recorded' and p.method=methods.method),0)+case when method='Cash' then coalesce((select opening_cash_cents from public.mass_periods where id=period_id),0)-coalesce((select sum(amount_cents) from public.expenses where mass_id=period_id and status in('recorded','reimbursed') and method='Cash'),0) else 0 end) from unnest(enum_range(null::public.payment_method)) methods(method);
$$;
revoke all on function public.finance_parse_math(text[],integer,integer,integer),public.finance_calculate_cents(text),public.finance_check_collection_balance(),public.finance_expected(uuid,integer,integer),public.finance_method_totals(uuid) from public,anon,authenticated;
commit;
