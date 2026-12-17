-- Remise commerciale sur la presta communication.
--
-- Une liste fermee de pourcentages cote application, bornee ici entre 0 et
-- 50 : au-dela, ce n'est plus une remise, c'est une autre offre, et elle doit
-- se discuter plutot que se saisir.
--
-- La remise n'est pas portee par un coupon Stripe. En mode abonnement, un
-- coupon s'applique a toute la session et raboterait aussi la mensualite : la
-- ligne de presta est donc facturee au montant deja remise.

alter table crm_venues add column if not exists presta_comm_remise_pct int not null default 0;
alter table venues add column if not exists presta_comm_remise_pct int not null default 0;

alter table crm_venues drop constraint if exists crm_venues_presta_comm_remise_valide;
alter table crm_venues add constraint crm_venues_presta_comm_remise_valide
  check (presta_comm_remise_pct >= 0 and presta_comm_remise_pct <= 50);

alter table venues drop constraint if exists venues_presta_comm_remise_valide;
alter table venues add constraint venues_presta_comm_remise_valide
  check (presta_comm_remise_pct >= 0 and presta_comm_remise_pct <= 50);
