-- Apply once after schema.sql. Keep the original game transaction private.
begin;
alter function public.louvre(text,text,uuid,text,int,text,uuid) set schema hunt;
revoke all on function hunt.louvre from public, anon, authenticated;

create function public.louvre(action text, code_input text, credential uuid,
  nickname text default null, item int default null, jpeg text default null,
  photo uuid default null, label_text text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  accepted constant text[] := array[
    'sphinx de tanis|sphinx of tanis|grand sphinx',
    'scribe accroupi|seated scribe',
    'code de hammurabi|code d hammurabi|code of hammurabi|code de hammurapi',
    'taureau androcephale aile|taureaux androcephales ailes|winged human headed bull|human headed winged bull|taureau aile a tete humaine',
    'venus de milo|aphrodite de milos|venus of milo',
    'victoire de samothrace|victory of samothrace|nike of samothrace',
    'diane de versailles|diana of versailles|artemis a la biche',
    'psyche ranimee par le baiser|psyche revived by cupid|amour et psyche',
    'esclave mourant|dying slave',
    'la joconde|mona lisa|monna lisa|portrait de lisa gherardini',
    'noces de cana|wedding feast at cana|wedding at cana',
    'vierge aux rochers|virgin of the rocks',
    'liberte guidant le peuple|liberty leading the people',
    'radeau de la meduse|raft of the medusa',
    'sacre de napoleon|sacre de l empereur napoleon|coronation of napoleon|consecration de l empereur napoleon',
    'chevaux de marly|horses of marly|cheval retenu par un palefrenier',
    'diane d anet|diane appuyee sur un cerf|diana of anet',
    'milon de crotone|milo of croton',
    'grand salon|grand drawing room',
    'grande salle a manger|grand dining room|large dining room'
  ];
begin
  if action='find' and (label_text=any(string_to_array(accepted[item],'|'))) is not true then
    raise exception 'Scan the matching museum label before scoring. Refresh if the scanner is missing.';
  end if;
  return hunt.louvre(action,code_input,credential,nickname,item,jpeg,photo);
end;
$$;
revoke all on function public.louvre from public;
grant execute on function public.louvre to anon, authenticated;
notify pgrst, 'reload schema';
commit;
