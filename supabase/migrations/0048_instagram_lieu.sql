-- ============================================================================
-- 0048 — Compte Instagram du lieu
--
-- Un client qui a passé une bonne soirée veut suivre le lieu, et le lieu veut
-- ce geste : c'est le seul lien qui subsiste une fois la salle fermée. Jusqu'à
-- présent il fallait sortir de Lucky, chercher l'enseigne dans Instagram, et
-- tomber sur trois comptes au nom voisin. Personne ne le faisait.
--
-- L'adresse se saisit dans le CRM, à l'endroit où l'on saisit déjà le reste de
-- la fiche, et vit sur `venues` parce que c'est elle que la page du lieu lit.
-- ============================================================================

alter table crm_venues add column if not exists instagram_url text;
alter table venues     add column if not exists instagram_url text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'venues_instagram_url_valide'
  ) then
    alter table venues add constraint venues_instagram_url_valide
      check (instagram_url is null or instagram_url ~* '^https?://(www\.)?instagram\.com/[^/?#]+');
  end if;
  if not exists (
    select 1 from pg_constraint where conname = 'crm_venues_instagram_url_valide'
  ) then
    alter table crm_venues add constraint crm_venues_instagram_url_valide
      check (instagram_url is null or instagram_url ~* '^https?://(www\.)?instagram\.com/[^/?#]+');
  end if;
end $$;

comment on column venues.instagram_url is
  'Compte Instagram du lieu, affiché comme bouton « Suivre » dans la salle. null = pas de bouton.';
