-- Isolated test workspaces. Browser-generated 256-bit private capabilities are verified by hash.
-- Each visitor can create a separate sample. No shared server credential or global administrator.
create schema turnout_test;
revoke all on schema turnout_test from public, anon, authenticated;
create table turnout_test.workspaces (
  id uuid primary key default gen_random_uuid(), capability_hash bytea unique not null, created_at timestamptz not null default now()
);
create table turnout_test.events (
  workspace_id uuid not null references turnout_test.workspaces(id),
  id uuid primary key, config jsonb not null, created_at timestamptz not null default now()
);
create table turnout_test.entries (
  id uuid primary key default gen_random_uuid(), event_id uuid not null references turnout_test.events(id),
  ticket text not null, request_id uuid not null, draw_request uuid, participant text not null,
  answers jsonb not null, prize_rank integer, prize_name text, delivered boolean not null default false,
  created_at timestamptz not null default now(), unique(event_id,ticket), unique(event_id,request_id)
);
create table turnout_test.inquiries (
  workspace_id uuid not null references turnout_test.workspaces(id),
  id uuid primary key, details jsonb not null, created_at timestamptz not null default now()
);
create index turnout_test_events_workspace on turnout_test.events(workspace_id);
create index turnout_test_inquiries_workspace on turnout_test.inquiries(workspace_id);
alter table turnout_test.events enable row level security;
alter table turnout_test.entries enable row level security;
alter table turnout_test.workspaces enable row level security;
alter table turnout_test.inquiries enable row level security;
revoke all on all tables in schema turnout_test from public, anon, authenticated;

create function turnout_test.event_config(p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare prize jsonb; i integer := 0; q jsonb; canonical jsonb := '[]';
begin
  if coalesce(jsonb_typeof(p),'') <> 'object' or octet_length(p::text)>40000
    or nullif(trim(p->>'title'),'') is null or length(p->>'title')>120
    or coalesce(p->>'status','') not in ('준비','진행','종료')
    or jsonb_typeof(p->'paid') is distinct from 'boolean'
    or coalesce(jsonb_typeof(p->'questions'),'')<>'array' or coalesce(jsonb_typeof(p->'prizes'),'')<>'array'
    then raise exception '행사명, 운영 상태와 설정을 확인해 줘.'; end if;
  if jsonb_array_length(p->'questions') not between 1 and 20 or jsonb_array_length(p->'prizes')<>5 then
    raise exception '설문 1~20개와 1~5등 경품을 입력해 줘.'; end if;
  for q in select value from jsonb_array_elements(p->'questions') loop
    if jsonb_typeof(q)<>'string' or length(trim(q#>>'{}')) not between 1 and 180 then raise exception '설문 문항을 확인해 줘.'; end if;
  end loop;
  for prize in select value from jsonb_array_elements(p->'prizes') loop
    i:=i+1;
    if coalesce(prize->>'rank','')<>i::text or length(trim(coalesce(prize->>'name',''))) not between 1 and 80
       or coalesce(prize->>'quantity','') !~ '^[0-9]{1,6}$' then raise exception '경품 등수, 이름과 인원을 확인해 줘.'; end if;
    canonical:=canonical||jsonb_build_array(jsonb_build_object('rank',i,'name',trim(prize->>'name'),'quantity',(prize->>'quantity')::int));
  end loop;
  if coalesce(p->>'startDate','')<>'' then perform (p->>'startDate')::date; end if;
  if coalesce(p->>'endDate','')<>'' then perform (p->>'endDate')::date; end if;
  if nullif(p->>'startDate','')::date > nullif(p->>'endDate','')::date then raise exception '종료일은 시작일 이후로 선택해 줘.'; end if;
  return jsonb_build_object('id',(p->>'id')::uuid,'title',trim(p->>'title'),'client',left(coalesce(p->>'client',''),120),
    'startDate',coalesce(p->>'startDate',''),'endDate',coalesce(p->>'endDate',''),'status',p->>'status','paid',p->'paid',
    'questions',p->'questions','prizes',canonical,'crew',left(coalesce(p->>'crew',''),1800),'equipment',left(coalesce(p->>'equipment',''),1800));
end $$;

create function turnout_test.inquiry_config(p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare
  schedule text := p->>'schedule';
  location_status text := p->>'locationStatus';
  method text := p->>'replyMethod';
  cfg jsonb;
begin
  if jsonb_typeof(p) is distinct from 'object' or p->>'id' is null or
     nullif(trim(p->>'title'),'') is null or length(p->>'title')>120 or octet_length(p::text)>16000
    then raise exception '문의할 행사명을 확인해 주세요.'; end if;
  cfg := jsonb_build_object('id',(p->>'id')::uuid,'title',trim(p->>'title'),'service',left(coalesce(p->>'service',''),100),
    'description',left(coalesce(p->>'description',''),1500),'status','접수');
  -- Browsers still serving the previous form submit this smaller set of fields.
  if not (p ?| array['schedule','locationStatus','setting','contactName','organization','replyMethod','phone','email','period']) then
    return cfg || jsonb_strip_nulls(jsonb_build_object('place',left(p->>'place',160),'date',left(p->>'date',10),
      'size',nullif(left(p->>'size',12),'')));
  end if;
  if exists(select 1 from jsonb_each(p) f where jsonb_typeof(f.value)<>'string')
     or coalesce(p->>'service','') not in ('행사 기획·대행','이벤트 프로그램','프로모터·행사 MC','물품 렌탈')
     or length(p->>'title')>80 or length(p->>'description')>1500
     or coalesce(schedule,'') not in ('미정','날짜 확정','대략적인 시기')
     or coalesce(location_status,'') not in ('미정','지역 입력')
     or coalesce(p->>'setting','') not in ('미정','실내','야외','실내·야외')
    then raise exception '행사 정보와 요청 사항을 확인해 주세요.'; end if;
  if schedule='날짜 확정' then
    if coalesce(p->>'date','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception '확정 날짜를 확인해 주세요.'; end if;
    perform (p->>'date')::date;
  elsif schedule='대략적인 시기' and length(trim(coalesce(p->>'period',''))) not between 1 and 80 then
    raise exception '예상 시기를 입력해 주세요.';
  end if;
  if location_status='지역 입력' and length(trim(coalesce(p->>'place',''))) not between 1 and 100 then
    raise exception '개최 지역을 입력해 주세요.'; end if;
  if length(trim(coalesce(p->>'contactName',''))) not between 1 and 50 or length(p->>'organization')>80
     or coalesce(method,'') not in ('전화','문자','이메일') then raise exception '담당자와 연락 방법을 확인해 주세요.'; end if;
  if method='이메일' then
    if length(p->>'email')>150 or coalesce(p->>'email','') !~ '^[^@[:space:]]+@[^@[:space:]]+$' then raise exception '이메일 주소를 확인해 주세요.'; end if;
  elsif length(p->>'phone')>25 or coalesce(p->>'phone','') !~ '^[+]?[0-9]([ -]?[0-9]){7,14}$' then
    raise exception '휴대폰 번호를 확인해 주세요.';
  end if;
  return cfg || jsonb_strip_nulls(jsonb_build_object(
    'schedule',schedule,'date',case when schedule='날짜 확정' then p->>'date' end,
    'period',case when schedule='대략적인 시기' then trim(p->>'period') end,
    'locationStatus',location_status,'place',case when location_status='지역 입력' then trim(p->>'place') end,
    'setting',p->>'setting','contactName',trim(p->>'contactName'),'organization',nullif(trim(p->>'organization'),''),
    'replyMethod',method,'phone',case when method<>'이메일' then p->>'phone' end,'email',case when method='이메일' then p->>'email' end));
end $$;

create table turnout_test.sales_leads (
  workspace_id uuid not null references turnout_test.workspaces(id),
  id bigint generated always as identity primary key,
  match_key bytea not null,
  details jsonb not null,
  source_file text not null,
  imported_at timestamptz not null default now(),
  unique(workspace_id,match_key)
);
create index turnout_test_leads_recent on turnout_test.sales_leads(workspace_id,imported_at desc,id);
alter table turnout_test.sales_leads enable row level security;
revoke all on table turnout_test.sales_leads from public, anon, authenticated;
revoke all on sequence turnout_test.sales_leads_id_seq from public, anon, authenticated;

-- Only workspace_api calls this helper after resolving the browser's private workspace.
create function turnout_test.sales_api(wid uuid, action text, p jsonb) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
  inserted integer;
  result jsonb;
  needle text := lower(trim(coalesce(p->>'query','')));
  start_at integer;
begin
  if action='salesLeads' then
    start_at := greatest(coalesce((p->>'offset')::integer,0),0);
    with matches as (
      select id,details,source_file,imported_at from turnout_test.sales_leads
      where workspace_id=wid and (needle='' or strpos(lower(concat_ws(' ',details->>'brand',
        details->>'event',details->>'venue',details->>'status')),needle)>0)
    ), page as (
      select * from matches order by imported_at desc,id limit 30 offset start_at
    )
    select jsonb_build_object('total',(select count(*) from matches),'rows',
      coalesce((select jsonb_agg(details || jsonb_build_object('id',id::text,'source',source_file)
        order by imported_at desc,id) from page),'[]'::jsonb)) into result;
    return result;
  end if;
  if action<>'importSalesLeads' or jsonb_typeof(p->'rows') is distinct from 'array'
      or nullif(trim(p->>'source'),'') is null then
    raise exception '업로드할 파일을 확인해 주세요.';
  end if;
  if exists (select 1 from jsonb_array_elements(p->'rows') rowdata
    where jsonb_typeof(rowdata) <> 'object'
      or jsonb_typeof(rowdata->'brand') is distinct from 'string'
      or jsonb_typeof(rowdata->'event') is distinct from 'string'
      or trim(rowdata->>'brand')='' or trim(rowdata->>'event')='') then
    raise exception '모든 행에 기업·브랜드와 행사명이 필요합니다.';
  end if;
  insert into turnout_test.sales_leads(workspace_id,match_key,details,source_file)
    select wid,sha256(convert_to(jsonb_build_array(
      lower(regexp_replace(rowdata->>'brand','[[:space:]]+','','g')),
      lower(regexp_replace(rowdata->>'event','[[:space:]]+','','g')),
      trim(coalesce(rowdata->>'start','')))::text,'UTF8')),
      rowdata - array['id','source'],p->>'source'
    from jsonb_array_elements(p->'rows') with ordinality as imported(rowdata,n)
    order by n on conflict(workspace_id,match_key) do nothing;
  get diagnostics inserted = row_count;
  return jsonb_build_object('added',inserted,'duplicates',jsonb_array_length(p->'rows')-inserted);
end $$;
revoke all on function turnout_test.sales_api(uuid,text,jsonb) from public,anon,authenticated;

create function turnout_test.workspace_api(action text, payload jsonb, credential text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare eid uuid; wid uuid; cfg jsonb; oldcfg jsonb; result jsonb; prior record; prize jsonb; capability bytea;
begin
  if credential is null or credential !~ '^[a-f0-9]{64}$' then raise exception '이 브라우저의 테스트 공간을 다시 열어 줘.'; end if;
  capability:=sha256(convert_to(credential,'UTF8'));
  select id into wid from turnout_test.workspaces where capability_hash=capability;
  if action='open' then
    if wid is null then
      insert into turnout_test.workspaces(capability_hash) values(capability) on conflict(capability_hash) do nothing returning id into wid;
      if found then
insert into turnout_test.events(workspace_id,id,config)
select wid,id,turnout_test.event_config(jsonb_build_object('id',id,'title','TURN OUT 럭키드로우','client','TURN OUT','startDate','','endDate','','status','진행','paid',true,
  'questions',jsonb_build_array('이번 행사에서 가장 기대하는 프로그램은 무엇인가요?'),
  'prizes','[{"rank":1,"name":"기프트 카드 5만원권","quantity":1},{"rank":2,"name":"블루투스 스피커","quantity":3},{"rank":3,"name":"브랜드 텀블러","quantity":5},{"rank":4,"name":"커피 쿠폰","quantity":10},{"rank":5,"name":"기념 스티커 팩","quantity":200}]'::jsonb))
from (select gen_random_uuid() as id) seed;
      else select id into wid from turnout_test.workspaces where capability_hash=capability; end if;
    end if;
    return jsonb_build_object('inbox',wid);
  end if;
  if wid is null then raise exception '이 브라우저의 테스트 공간을 먼저 열어 줘.'; end if;
  case action
    when 'salesLeads', 'importSalesLeads' then return turnout_test.sales_api(wid,action,payload);
    when 'events' then select coalesce(jsonb_agg(config order by created_at desc,id),'[]') into result from turnout_test.events where workspace_id=wid;
    when 'saveEvent' then
      cfg:=turnout_test.event_config(payload); eid:=(cfg->>'id')::uuid;
      perform pg_advisory_xact_lock(hashtextextended(eid::text,0));
      perform 1 from turnout_test.workspaces where id=wid for update;
      if exists(select 1 from turnout_test.events where id=eid and workspace_id<>wid) then raise exception '이 테스트 공간의 행사를 선택해 줘.'; end if;
      select config into oldcfg from turnout_test.events where id=eid and workspace_id=wid for update;
      if oldcfg is null and (select count(*) from turnout_test.events where workspace_id=wid)>=50 then raise exception '테스트 공간당 행사는 50개까지 만들 수 있어.'; end if;
      if oldcfg is not null and oldcfg->'questions'<>cfg->'questions' and exists(select 1 from turnout_test.entries where event_id=eid) then
        raise exception '응답이 있는 행사의 설문은 그대로 보존해. 새 설문은 행사를 복제해서 설정해 줘.'; end if;
      for prior in select prize_rank, max(prize_name) as name,count(*) as won from turnout_test.entries where event_id=eid and prize_rank is not null group by prize_rank loop
        prize:=cfg->'prizes'->(prior.prize_rank-1);
        if prize->>'name'<>prior.name or (prize->>'quantity')::int<prior.won then raise exception '당첨자가 있는 등수는 기존 상품명과 당첨 수량을 유지해 줘.'; end if;
      end loop;
      insert into turnout_test.events(workspace_id,id,config) values(wid,eid,cfg) on conflict(id) do update set config=excluded.config where turnout_test.events.workspace_id=wid; return cfg;
    when 'entries' then
      select coalesce(jsonb_agg(jsonb_build_object('id',id,'ticket',ticket,'participant',participant,'answers',answers,'prizeRank',prize_rank,
        'prizeName',prize_name,'delivered',delivered,'createdAt',created_at) order by created_at desc,id),'[]') into result
        from turnout_test.entries where event_id=(payload->>'id')::uuid and exists(select 1 from turnout_test.events e where e.id=event_id and e.workspace_id=wid);
    when 'deliver' then
      update turnout_test.entries set delivered=true where event_id=(payload->>'id')::uuid and ticket=upper(trim(payload->>'ticket')) and prize_rank is not null and exists(select 1 from turnout_test.events e where e.id=event_id and e.workspace_id=wid);
      if not found then raise exception '지급할 당첨 기록을 찾을 수 없어.'; end if; return 'true';
    when 'inquiries' then select coalesce(jsonb_agg(details||jsonb_build_object('createdAt',created_at) order by created_at desc,id),'[]') into result from turnout_test.inquiries where workspace_id=wid;
    when 'saveInquiry' then
      if coalesce(payload->>'status','') not in ('접수','상담 중','확정','행사 전환','종료') then raise exception '문의 상태를 확인해 주세요.'; end if;
      update turnout_test.inquiries set details=details||jsonb_build_object('status',payload->>'status')
        where workspace_id=wid and id=(payload->>'id')::uuid returning details into result;
      if not found then raise exception '이 테스트 공간의 문의를 선택해 줘.'; end if;
    when 'convertInquiry' then
      eid:=(payload->>'id')::uuid;
      select details into cfg from turnout_test.inquiries where workspace_id=wid and id=eid for update;
      if not found then raise exception '이 테스트 공간의 문의를 선택해 줘.'; end if;
      perform pg_advisory_xact_lock(hashtextextended(eid::text,0));
      if not exists(select 1 from turnout_test.events where workspace_id=wid and id=eid) then
        perform turnout_test.workspace_api('saveEvent',jsonb_build_object(
          'id',eid,'title',cfg->>'title','client',cfg->>'organization','startDate',cfg->>'date','endDate',cfg->>'date',
          'paid',false,'status','준비','questions',payload->'questions','prizes',payload->'prizes',
          'crew',case when cfg->>'service'='프로모터·행사 MC' then cfg->>'description' end,
          'equipment',case when cfg->>'service'='물품 렌탈' then cfg->>'description' end),credential);
      end if;
      update turnout_test.inquiries set details=details||jsonb_build_object('status','행사 전환') where workspace_id=wid and id=eid;
      return 'true';
    else raise exception '지원하지 않는 관리 작업이야.';
  end case;
  return result;
end $$;

create function turnout_test.public_api(action text, payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare eid uuid; wid uuid; cfg jsonb; request_key uuid; row_data turnout_test.entries; prize record; available integer; pick integer; code text; answer jsonb;
begin
  if action='inquire' then
    cfg:=turnout_test.inquiry_config(payload||jsonb_build_object('status','접수'));
    select id into wid from turnout_test.workspaces where id=(payload->>'inbox')::uuid for update;
    if wid is null then raise exception '테스트 문의 링크를 확인해 줘.'; end if;
    if exists(select 1 from turnout_test.inquiries where workspace_id=wid and id=(cfg->>'id')::uuid) then return 'true'; end if;
    if (select count(*) from turnout_test.inquiries where workspace_id=wid)>=300 then raise exception '테스트 문의함이 가득 찼어.'; end if;
    insert into turnout_test.inquiries(workspace_id,id,details) values(wid,(cfg->>'id')::uuid,cfg) on conflict do nothing;
    if not found then raise exception '새 문의서를 작성해 줘.'; end if; return 'true';
  end if;
  eid:=(payload->>'id')::uuid;
  if action='event' then
    select config - array['client','paid','crew','equipment'] into cfg from turnout_test.events where id=eid;
    if cfg is null then raise exception '행사 링크를 확인해 줘.'; end if; return cfg;
  end if;
  if action not in ('submit','draw') then raise exception '지원하지 않는 행사 작업이야.'; end if;
  select config into cfg from turnout_test.events where id=eid for update;
  if not found then raise exception '행사 링크를 확인해 줘.'; end if;
  request_key:= (payload->>'requestId')::uuid;
  if request_key is null then raise exception '페이지를 새로고침하고 다시 시도해 줘.'; end if;
  if action='submit' then
    select * into row_data from turnout_test.entries where event_id=eid and request_id=request_key;
    if found then return jsonb_build_object('ticket',row_data.ticket); end if;
  else
    select * into row_data from turnout_test.entries where event_id=eid and ticket=upper(trim(payload->>'ticket')) for update;
    if not found then raise exception '응모권 번호를 확인해 줘.'; end if;
    if row_data.prize_rank is not null then
      if row_data.draw_request=request_key then return jsonb_build_object('rank',row_data.prize_rank,'name',row_data.prize_name); end if;
      raise exception '이미 추첨에 사용한 응모권이야.';
    end if;
  end if;
  if cfg->>'status'<>'진행' or (now() at time zone 'Asia/Seoul')::date < nullif(cfg->>'startDate','')::date or
    (now() at time zone 'Asia/Seoul')::date > nullif(cfg->>'endDate','')::date then raise exception '지금은 행사 운영 시간이 아니야.'; end if;
  if action='submit' then
    if length(trim(coalesce(payload->>'participant',''))) not between 1 and 70 or jsonb_typeof(payload->'answers') is distinct from 'array'
      or jsonb_array_length(payload->'answers')<>jsonb_array_length(cfg->'questions') then raise exception '닉네임과 설문 응답을 확인해 줘.'; end if;
    for answer in select value from jsonb_array_elements(payload->'answers') loop
      if jsonb_typeof(answer)<>'string' or length(trim(answer#>>'{}')) not between 1 and 600 then raise exception '모든 문항에 600자 이내로 답해 줘.'; end if;
    end loop;
    if (select count(*) from turnout_test.entries where event_id=eid)>=3000 then raise exception '테스트 행사 참여 한도에 도달했어.'; end if;
    loop
      code:='TO-'||upper(left(replace(gen_random_uuid()::text,'-',''),10));
      exit when not exists(select 1 from turnout_test.entries where event_id=eid and ticket=code);
    end loop;
    insert into turnout_test.entries(event_id,ticket,request_id,participant,answers) values(eid,code,request_key,trim(payload->>'participant'),payload->'answers');
    return jsonb_build_object('ticket',code);
  end if;
  select sum((v->>'quantity')::integer)::int - (select count(*)::int from turnout_test.entries where event_id=eid and prize_rank is not null)
    into available from jsonb_array_elements(cfg->'prizes') v;
  if available<=0 then raise exception '모든 경품이 소진됐어.'; end if;
  pick:=floor(random()*available)::int;
  for prize in select v->>'name' as name,(v->>'rank')::integer as rank,(v->>'quantity')::integer-coalesce(used.count,0)::int as remaining
    from jsonb_array_elements(cfg->'prizes') v left join (select prize_rank,count(*) from turnout_test.entries where event_id=eid and prize_rank is not null group by prize_rank) used
    on used.prize_rank=(v->>'rank')::int order by (v->>'rank')::int loop
    if pick<prize.remaining then
      update turnout_test.entries set prize_rank=prize.rank,prize_name=prize.name,draw_request=request_key where id=row_data.id;
      return jsonb_build_object('rank',prize.rank,'name',prize.name);
    end if;
    pick:=pick-prize.remaining;
  end loop;
  raise exception '추첨을 다시 시도해 줘.';
end $$;

create function public.turnout_workspace(action text,payload jsonb,credential text) returns jsonb
language sql security invoker set search_path='' as $$ select turnout_test.workspace_api(action,payload,credential); $$;
create function public.turnout_public(action text,payload jsonb) returns jsonb
language sql security invoker set search_path='' as $$ select turnout_test.public_api(action,payload); $$;
revoke all on all functions in schema turnout_test from public,anon,authenticated;
revoke all on function public.turnout_workspace(text,jsonb,text),public.turnout_public(text,jsonb) from public,anon,authenticated;
grant usage on schema turnout_test to anon, authenticated;
grant execute on function turnout_test.workspace_api(text,jsonb,text),turnout_test.public_api(text,jsonb),public.turnout_workspace(text,jsonb,text),public.turnout_public(text,jsonb) to anon,authenticated;
notify pgrst,'reload schema';

-- Supabase's RLS event trigger runs on DDL. Client roles only need the app RPCs.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;
