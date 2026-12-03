-- ============================================================================
-- 0047 — Remise Lucky par ligne de carte
--
-- Un lieu ne marge pas pareil sur une coupe de champagne, un cocktail ou un
-- verre de vin. Jusqu'ici la remise était unique pour tout l'établissement,
-- ce qui obligeait à aligner le taux sur le produit le moins margé — donc à
-- offrir trop peu partout ailleurs.
--
-- La remise du lieu (venues.lucky_discount_percent) reste la valeur par
-- défaut : c'est elle qui est négociée à la signature et qui s'applique à
-- toute ligne qui ne dit rien. Une ligne peut la surcharger ; null signifie
-- « taux du lieu », ce qui n'est pas la même chose que 0 %.
-- ============================================================================

alter table venue_menu_items
  add column if not exists remise_percent int;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'venue_menu_items_remise_percent_valide'
  ) then
    alter table venue_menu_items add constraint venue_menu_items_remise_percent_valide
      check (remise_percent is null or remise_percent between 0 and 100);
  end if;
end $$;

comment on column venue_menu_items.remise_percent is
  'Remise Lucky propre à cette ligne, en pourcentage. null = appliquer venues.lucky_discount_percent.';
