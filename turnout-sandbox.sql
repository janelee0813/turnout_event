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
begin
  if nullif(trim(p->>'title'),'') is null or length(p->>'title')>120 or octet_length(p::text)>16000
    then raise exception '문의할 행사명을 확인해 줘.'; end if;
  return jsonb_build_object('id',(p->>'id')::uuid,'title',trim(p->>'title'),'service',left(coalesce(p->>'service',''),100),
    'place',left(coalesce(p->>'place',''),160),'size',left(coalesce(p->>'size',''),12),'date',left(coalesce(p->>'date',''),10),
    'description',left(coalesce(p->>'description',''),1500),'status',left(coalesce(p->>'status','접수'),40));
end $$;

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
      cfg:=turnout_test.inquiry_config(payload);
      update turnout_test.inquiries set details=cfg where workspace_id=wid and id=(cfg->>'id')::uuid;
      if not found then raise exception '이 테스트 공간의 문의를 선택해 줘.'; end if; return cfg;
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
