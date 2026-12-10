-- Run manually in the Supabase SQL editor AFTER the migrations.
-- First set the real administrator's email and name in this SQL session:
-- SET etcf.bootstrap_email = 'your-authorized-account@edmontontamilcatholics.ca';
-- SET etcf.bootstrap_name = 'Your administrator name';
do $$declare email text:=lower(trim(current_setting('etcf.bootstrap_email',true)));name text:=trim(current_setting('etcf.bootstrap_name',true));begin
 if email is null or email !~ '^[a-z0-9.!#$%&''*+/=?^_`{|}~-]+@edmontontamilcatholics\.ca$' or name is null or length(name)<2 then raise exception 'Set a real ETCF bootstrap email and administrator name first.';end if;
 if exists(select 1 from public.authorized_users where role='admin' and active) then raise exception 'An administrator already exists. Manage access through the application.';end if;
 insert into public.authorized_users(email,full_name,role,active,can_reopen) values(email,name,'admin',true,true);end;$$;
