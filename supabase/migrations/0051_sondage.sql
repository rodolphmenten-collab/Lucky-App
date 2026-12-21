-- ============================================================================
-- 0051 — Sondage public « Est-ce qu'on a envie de Lucky ? »
--
-- Les gérants ne répondent pas aux mails parce qu'on leur parle d'un produit
-- dont personne ne leur a prouvé l'usage. Ce sondage existe pour produire ce
-- chiffre-là : combien de gens sortent, combien ont déjà eu envie d'aborder
-- sans oser, combien iraient plutôt dans un lieu qui propose Lucky.
--
-- La table est ouverte en écriture à tout le monde, y compris aux visiteurs
-- non connectés — c'est un sondage public, personne ne va créer un compte
-- pour y répondre. Elle est fermée en lecture : aucune policy select, donc
-- seul le service role (la page de résultats, côté serveur) peut la lire.
-- Une réponse n'est pas rattachée à un compte : on ne stocke pas d'IP, pas
-- d'identifiant, et l'e-mail est facultatif.
-- ============================================================================

create table if not exists survey_responses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),

  -- Qui répond
  age_bracket text not null check (age_bracket in ('-18', '18-24', '25-34', '35-44', '45+')),
  sorties_par_mois text not null check (sorties_par_mois in ('0-1', '2-4', '5-8', '9+')),
  ville text check (ville is null or char_length(ville) <= 80),

  -- Le problème
  deja_envie text not null check (deja_envie in ('souvent', 'parfois', 'jamais')),
  frein text check (frein is null or frein in ('refus', 'moment', 'dispo', 'amis', 'aucun')),

  -- La solution
  utiliserait text not null check (utiliserait in ('oui', 'si_monde', 'peut_etre', 'non')),
  irait_pour_lucky text not null check (irait_pour_lucky in ('oui', 'peut_etre', 'non')),

  -- Le reste
  commentaire text check (commentaire is null or char_length(commentaire) <= 500),
  email text check (email is null or char_length(email) <= 160),
  source text check (source is null or char_length(source) <= 40)
);

create index if not exists survey_responses_created_at_idx
  on survey_responses (created_at desc);

alter table survey_responses enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where tablename = 'survey_responses' and policyname = 'survey_responses_insert_public'
  ) then
    create policy survey_responses_insert_public on survey_responses
      for insert to anon, authenticated
      with check (true);
  end if;
end $$;

comment on table survey_responses is
  'Réponses au sondage public /sondage. Écriture ouverte, lecture réservée au service role.';
comment on column survey_responses.source is
  'D''où vient la personne : qr, insta, lien, lieu… Sert à savoir quel canal remplit le sondage.';
