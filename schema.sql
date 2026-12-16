begin;
create schema hunt;
revoke all on schema hunt from public, anon, authenticated;
create table hunt.games (
  code text primary key default upper(left(replace(gen_random_uuid()::text,'-',''),10)),
  host uuid not null,
  closed boolean not null default false
);
create table hunt.players (
  id uuid primary key default gen_random_uuid(),
  game text references hunt.games not null,
  token uuid not null,
  nickname text check(length(nickname) between 1 and 22) not null,
  unique(game,token), unique(game,nickname)
);
create table hunt.photos (
  id uuid primary key default gen_random_uuid(),
  player uuid references hunt.players not null,
  item int check(item between 1 and 20) not null,
  jpeg text not null check(length(jpeg) between 100 and 150000 and left(jpeg,4)='/9j/' and jpeg ~ '^[a-zA-Z0-9+/]+=*$'),
  unique(player,item)
);

-- Game codes permit reading. Private browser tokens authorize changes.
create function public.louvre(action text, code_input text, credential uuid,
  nickname text default null, item int default null, jpeg text default null, photo uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  g hunt.games;
  me uuid;
begin
  if credential is null then raise exception 'Missing player token'; end if;
  if action='create' then
    insert into hunt.games(host) values(credential) returning * into g;
  elsif action in ('join','find','close') then
    select * into g from hunt.games where code=code_input for update;
  else
    select * into g from hunt.games where code=code_input;
  end if;
  if g.code is null then raise exception 'Check the game code'; end if;
  select id into me from hunt.players where game=g.code and token=credential;
  if action='photo' then
    return (select to_jsonb(f.jpeg) from hunt.photos f join hunt.players p on p.id=f.player
            where f.id=photo and p.game=g.code);
  end if;
  if action in ('create','join') and me is null and not g.closed then
    insert into hunt.players(game,token,nickname) values(g.code,credential,btrim(nickname)) returning id into me;
  elsif action='close' then
    if credential<>g.host then raise exception 'Only the host can close this game'; end if;
    update hunt.games set closed=true where code=g.code returning * into g;
  elsif action='find' then
    if g.closed or me is null then raise exception 'Game closed or player missing'; end if;
    insert into hunt.photos(player,item,jpeg) values(me,item,jpeg);
  end if;
  return jsonb_build_object('code',g.code,'closed',g.closed,'host',credential=g.host,'me',me,
    'players',(select jsonb_agg(jsonb_build_object('id',p.id,'name',p.nickname,
      'bag',coalesce((select jsonb_object_agg(f.item,f.id) from hunt.photos f where f.player=p.id),'{}'::jsonb))
      order by p.nickname) from hunt.players p where p.game=g.code));
exception when unique_violation then raise exception 'That name or find is already taken';
end;
$$;
revoke all on function public.louvre from public;
grant execute on function public.louvre to anon, authenticated;
commit;
