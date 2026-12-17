-- Presta communication : une prestation ponctuelle vendue avec l'abonnement.
--
-- Deux colonnes et non une : la fiche CRM porte l'intention commerciale (ce
-- qui part au contrat), le lieu porte ce qui a ete facture. C'est le meme
-- partage que pour la formule et l'engagement, et il permet de repondre a
-- « ce lieu a-t-il paye sa presta » sans relire le CRM.

alter table crm_venues add column if not exists presta_comm boolean not null default false;
alter table venues add column if not exists presta_comm boolean not null default false;

comment on column crm_venues.presta_comm is
  'Presta communication retenue pour ce lieu : ajoutee au contrat et au lien de paiement.';
comment on column venues.presta_comm is
  'Presta communication facturee avec l''abonnement, en ligne unique sur la premiere facture.';
