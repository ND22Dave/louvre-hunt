begin;
alter table hunt.games add column goal int not null default 20 check(goal in (5,10,15,20)),
  add column finished date;
alter table hunt.players add column ballot uuid references hunt.photos,
  add column marks text[] not null default '{}';
create table hunt.requests (
  id uuid primary key default gen_random_uuid(),
  player uuid not null references hunt.players,
  item int not null check(item between 1 and 20),
  jpeg text not null check(length(jpeg) between 100 and 150000 and left(jpeg,4)='/9j/' and jpeg ~ '^[a-zA-Z0-9+/]+=*$'),
  state text not null default 'waiting',
  unique(player,item)
);
alter function public.louvre rename to checked_find;
alter function public.checked_find set schema hunt;
revoke all on function hunt.checked_find from public, anon, authenticated;

create function public.louvre(action text, code_input text, credential uuid,
 nickname text default null, item int default null, jpeg text default null,
 photo uuid default null, label_text text default null, target int default 20)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 g hunt.games;
 who uuid;
 req hunt.requests;
 result jsonb;
 event text;
begin
 if action='photo' then
   return hunt.checked_find(action,code_input,credential,nickname,item,jpeg,photo,label_text);
 end if;
 if action='create' then
   result:=hunt.checked_find(action,code_input,credential,nickname,item,jpeg,photo,label_text);
   update hunt.games set goal=target where code=result->>'code' returning * into g;
 else
   if action='read' then
     select * into g from hunt.games where code=code_input;
   else
     select * into g from hunt.games where code=code_input for update;
   end if;
   if g.code is null then raise exception 'Check the game code'; end if;
 end if;
 select id into who from hunt.players where game=g.code and token=credential;
 if action in ('review','accept','decline','vote','hint','laugh','win','quiz','find') then
   if g.closed or who is null then raise exception 'Game closed or player missing'; end if;
 end if;
 if action in ('find','review') then
   if (select count(*) from hunt.photos f where f.player=who)>=g.goal then raise exception 'Expedition goal reached'; end if;
   if action='review' then
     if exists(select 1 from hunt.photos f where f.player=who and f.item=$5) then raise exception 'Already found'; end if;
     insert into hunt.requests as r(player,item,jpeg) values(who,item,jpeg)
       on conflict on constraint requests_player_item_key do update set jpeg=excluded.jpeg,state='waiting';
   else
     perform hunt.checked_find(action,g.code,credential,nickname,item,jpeg,photo,label_text);
     update hunt.requests r set state='matched' where r.player=who and r.item=$5;
   end if;
 elsif action in ('accept','decline','inspect') then
   if credential is distinct from g.host then raise exception 'Only the host can review'; end if;
   select r.* into req from hunt.requests r join hunt.players p on p.id=r.player
     where r.id=photo and p.game=g.code and r.state='waiting';
   if req.id is null then raise exception 'Request already resolved'; end if;
   if action='inspect' then return to_jsonb(req.jpeg); end if;
   if action='accept' then
     if (select count(*) from hunt.photos f where f.player=req.player)>=g.goal then raise exception 'Expedition goal reached'; end if;
     insert into hunt.photos(player,item,jpeg) values(req.player,req.item,req.jpeg);
   end if;
   update hunt.requests set state=action where id=req.id;
 elsif action='vote' then
   if not exists(select 1 from hunt.photos f join hunt.players p on p.id=f.player
      where f.id=photo and p.game=g.code and p.id<>who) then raise exception 'Choose another player’s photo'; end if;
   update hunt.players set ballot=photo where id=who;
 elsif action in ('hint','laugh','win','quiz') then
   if item is null or item not between 1 and 20 or
      (action<>'hint') <> exists(select 1 from hunt.photos f where f.player=who and f.item=$5)
      then raise exception 'Check the discovery'; end if;
   event:=action||item;
   update hunt.players set marks=array_append(marks,event) where id=who and not event=any(marks);
 elsif action in ('join','close') then
   perform hunt.checked_find(action,g.code,credential,nickname,item,jpeg,photo,label_text);
   if action='close' then
     update hunt.games set finished=coalesce(finished,current_date) where code=g.code returning * into g;
   else
     select id into who from hunt.players where game=g.code and token=credential;
   end if;
 end if;
 result:=hunt.checked_find('read',g.code,credential);
 return result || jsonb_build_object('goal',g.goal,'finished',g.finished,
   'ballot',(select ballot from hunt.players where id=who),
   'marks',(select jsonb_object_agg(id,marks) from hunt.players where game=g.code),
   'votes',(select jsonb_object_agg(id,n) from (select ballot id,count(*) n from hunt.players where game=g.code and ballot is not null group by ballot) v),
   'requests',(select jsonb_agg(jsonb_build_object('id',r.id,'player',r.player,'item',r.item,'state',r.state) order by r.id)
   from hunt.requests r join hunt.players p on p.id=r.player where p.game=g.code
   and (p.id=who or credential=g.host) and r.state in ('waiting','decline')));
end;
$$;
revoke all on function public.louvre from public;
grant execute on function public.louvre to anon,authenticated;
notify pgrst,'reload schema';
commit;
