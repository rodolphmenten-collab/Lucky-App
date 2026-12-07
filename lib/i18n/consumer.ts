export type ConsumerLang = 'en' | 'fr' | 'es';

export const SUPPORTED_LANGS: ConsumerLang[] = ['en', 'fr', 'es'];

/**
 * Contractions francaises devant un nom de lieu.
 *
 * Les noms d'etablissements portent presque toujours leur article : « le
 * lucky », « la Belle Equipe », « l'Entrepot », « Les Princes ». Colle dans une
 * phrase sans precaution, cela donnait « assez proche de le lucky » et « les
 * actualites du le lucky » — une faute que tout le monde voit, affichee au
 * moment exact ou l'on demande a quelqu'un de faire confiance au service.
 *
 * Ces deux fonctions ne font que ce que fait la langue : elles contractent
 * quand il faut, et laissent le nom tranquille quand il n'a pas d'article.
 */
function articleInitial(nom: string): 'le' | 'la' | 'les' | 'elision' | null {
  const n = nom.trim().toLowerCase();
  if (/^l[\u2019']/.test(n)) return 'elision';
  if (/^les\s/.test(n)) return 'les';
  if (/^le\s/.test(n)) return 'le';
  if (/^la\s/.test(n)) return 'la';
  return null;
}

/** « le lucky » -> « du lucky » ; « Cherine » -> « de Cherine ». */
export function duLieu(nom: string): string {
  const sansArticle = nom.trim().replace(/^(le|la|les)\s+/i, '');
  switch (articleInitial(nom)) {
    case 'le':
      return `du ${sansArticle}`;
    case 'les':
      return `des ${sansArticle}`;
    case 'la':
      return `de la ${sansArticle}`;
    case 'elision':
      return `de ${nom.trim()}`;
    default:
      return /^[aeiouyhAEIOUYH\u00e0\u00e9\u00e8\u00ea]/.test(nom.trim())
        ? `d\u2019${nom.trim()}`
        : `de ${nom.trim()}`;
  }
}

/** « le lucky » -> « au lucky » ; « Cherine » -> « a Cherine ». */
export function auLieu(nom: string): string {
  const sansArticle = nom.trim().replace(/^(le|la|les)\s+/i, '');
  switch (articleInitial(nom)) {
    case 'le':
      return `au ${sansArticle}`;
    case 'les':
      return `aux ${sansArticle}`;
    case 'la':
      return `\u00e0 la ${sansArticle}`;
    case 'elision':
      return `\u00e0 ${nom.trim()}`;
    default:
      return `\u00e0 ${nom.trim()}`;
  }
}

export function detectBrowserLang(): ConsumerLang {
  if (typeof navigator === 'undefined') return 'en';
  const raw = navigator.language?.toLowerCase() ?? 'en';
  if (raw.startsWith('fr')) return 'fr';
  if (raw.startsWith('es')) return 'es';
  return 'en';
}

// Le type etait `any`, donc rien ne verifiait que les trois langues portent
// les memes cles : une cle deplacee d'un bloc a l'autre passait la compilation
// et ne se voyait qu'a l'ecran, en « undefined » — ou en page blanche quand la
// cle manquante etait une fonction. L'anglais sert desormais de reference.
const copie = {
  en: {
    intentions: { dating: 'Dating', business: 'Business', social: 'Social', friends: 'With friends', looking: 'Just looking' },
    filters: { everyone: 'Everyone' },
    login: {
      eyebrow: 'Sign in',
      title: 'Enter the room.',
      subtitle: "We'll email you a sign-in code.",
      emailPlaceholder: 'you@example.com',
      sendCode: 'Send code',
      sending: 'Sending…',
      codeSentTo: 'Check',
      codePlaceholder: 'Code',
      continue: 'Continue',
      verifying: 'Verifying…',
      useOtherEmail: 'Use a different email',
      back: '← Back',
    },
    onboarding: {
      eyebrowNew: 'Welcome',
      eyebrowEdit: 'Edit profile',
      titleNew: 'A few things about you.',
      titleEdit: 'Update your details.',
      subtitle: "Under 30 seconds. Nothing here is public until you join a room.",
      photoHint: 'A real, recent photo of your face.',
      firstName: 'First name',
      age: 'Age (18+)',
      ageInvalide: 'Lucky is for adults only. Please enter your age — 18 or over.',
      city: 'City',
      job: 'Job / company',
      bio: 'Short bio (optional)',
      linkedin: 'LinkedIn profile (optional)',
      whatFor: 'What are you here for?',
      continueBtn: 'Continue',
      saveBtn: 'Save changes',
      saving: 'Saving…',
      almostThere: "Almost there — we just need to confirm it's really you.",
      required: "Add your name and at least one reason you're here.",
      interests: 'Interests (optional)',
      morePhotos: 'More photos (optional)',
      addPhoto: 'Add',
    },
    room: {
      leave: 'Leave the room',
      stillHere: 'Still here?',
      yesStillHere: "Yes, I'm still here",
      noOneHere: 'No one matching this filter is here right now. Check back soon.',
      wave: 'MESSAGE',
      waved: 'OPENING…',
      waveBack: 'REPLY',
      wavedAtYou: 'Wrote to you',
      leftMessage: "You've left",
      rejoin: 'Rejoin',
    },
    nav: { messages: 'Messages', profile: 'Profile' },
    join: {
      title: 'Who\u2019s here tonight',
      cta: 'See who\u2019s here',
      subtitle: (venue: string) =>
        `Your phone confirms you\u2019re at ${venue} — that\u2019s all that stands between you and the room. Your position is never stored, and never shown to anyone.`,
      promptHint: 'Your phone will ask for permission \u2014 tap \u201cAllow\u201d.',
      // Dit avant la fenetre du telephone, en gros, et nomme le bouton exact a
      // toucher : c'est la seule seconde ou la personne decide, et un refus
      // reflexe coute tout le reste du parcours.
      promptFort: {
        inApp: 'You opened this page inside another app, which cannot share your location. Tap the \u22ef button and choose \u201cOpen in browser\u201d first.',
        iosSafari: 'Your phone is about to ask. Tap \u201cAllow\u201d \u2014 not \u201cDon\u2019t Allow\u201d.',
        iosChrome: 'Your phone is about to ask. Tap \u201cAllow\u201d \u2014 not \u201cDon\u2019t Allow\u201d.',
        iosAutre: 'Your phone is about to ask. Tap \u201cAllow\u201d \u2014 not \u201cDon\u2019t Allow\u201d.',
        androidChrome: 'Your phone is about to ask. Tap \u201cWhile using the app\u201d.',
        desktop: 'Your browser is about to ask. Click \u201cAllow\u201d.',
      },
      promptPourquoi: 'Only to confirm you are in the venue. Your position is never stored, and never shown to anyone.',
      copierLien: 'Copy the link',
      suivreInstagram: 'Follow on Instagram',
      lienCopie: 'Link copied \u2014 paste it in Safari or Chrome',
      confirming: 'Confirming…',
      outOfRange: (venue: string) => `You don't look close enough to ${venue} yet. Move inside the venue and try again.`,
      outOfRangeDistance: (metres: number) => `Your phone places you about ${metres} m from the venue.`,
      noGeoSupport: 'Your browser doesn\u2019t support location — try a different device.',
      needsLocation: 'Location access is off. Check your browser or phone settings (Privacy → Location) and allow it for this site, then try again.',
      locationHelpTitle: 'Location is turned off',
      locationHelpBody: 'We can\u2019t open your settings for you — no website can, on any phone, for security reasons. Follow these steps, then come back here.',
      locationHelpRetry: 'I\u2019ve enabled it — reload the page',
      locationHelpReload: 'The page has to be reloaded for the browser to see the new permission — tapping retry alone won\u2019t do it.',
      locationSteps: {
        inApp: ['You opened this page inside another app (Instagram, Facebook, WhatsApp…)', 'Tap the \u22ef or \u2197 button in the corner', 'Choose \u201cOpen in browser\u201d \u2014 Safari or Chrome', 'Try again there'],
        iosSafari: ['Tap the \u22ef button in the address bar', 'Scroll to the bottom, tap Location', 'Choose \u201cAsk\u201d', 'Reload the page, then tap Allow'],
        iosChrome: ['Open the Settings app', 'Scroll down and tap Chrome', 'Tap Location and choose \u201cWhile Using the App\u201d', 'Come back here and reload the page'],
        iosAutre: ['Open the Settings app', 'Scroll down and tap the browser you are using', 'Tap Location and choose \u201cWhile Using the App\u201d', 'Come back here and reload the page'],
        androidChrome: ['Tap the \u24d8 or padlock icon next to the address bar', 'Tap Permissions (or Site settings)', 'Set Location to Allow', 'Reload the page'],
        desktop: ['Click the padlock or \u24d8 icon in the address bar', 'Find Location in the site permissions', 'Set it to Allow', 'Reload the page'],
      },
      genericError: 'Something went wrong. Try again.',
      peopleHere: (count: number, open: number) => `${count} people here · ${open} open to meeting`,
      termsPrefix: 'I confirm I am 18 or over, and I agree to the',
      termsLink: 'Terms of Use',
      termsAnd: 'and the',
      privacyLink: 'Privacy Policy',
      poweredBy: 'Powered by Lucky',
      termsRequired: 'Please confirm you are 18 or over and accept the Terms of Use to continue.',
      enableNotifications: 'Get notified about new messages',
      notificationsEnabled: 'Notifications on',
      iosInstallTitle: "Don't miss a message",
      iosInstallBody: (venue: string) =>
        `Add ${venue} to your Home Screen to get notified — tap the Share button below, then "Add to Home Screen".`,
      iosInstallDismiss: 'Maybe later',
    },
    suivre: {
      label: (venue: string) => `Keep me posted about ${venue}`,
      aide: (venue: string) =>
        `${venue} gets your email address and may write to you about its news. Optional, and you can stop at any time — right here.`,
      actif: (venue: string) => `You're following ${venue}.`,
      retirer: 'Stop following',
      erreur: "That didn't save. Try again.",
    },
    chat: {
      placeholder: 'Type a message…',
      send: 'Send',
      report: 'Report',
      block: 'Block',
      justMatched: 'You should meet.',
      justMatchedBody: (venue: string) => `You're both at ${venue}. Say hello.`,
      dismiss: 'Dismiss',
      suggestOpener: '✨ Suggest an opener',
      suggesting: 'Thinking…',
      didYouMeet: (name: string) => `Did you meet ${name}?`,
      yes: 'Yes',
      no: 'Not yet',
      thanksFeedback: 'Thanks for letting us know!',
      blocked: 'User blocked.',
      reported: "Thanks — we'll review this.",
      reportProfile: 'Report this profile',
      reportTitle: 'Report and block',
      reportIntro: 'They will no longer see you, and can no longer contact you. We review every report.',
      reportReasonCsae: 'A photo showing a minor in a sexual context',
      reportReasonNcii: 'An intimate photo of someone shared without their consent',
      reportReasonInappropriate: 'Inappropriate behaviour',
      reportReasonHarassment: 'Harassment or insults',
      reportReasonFake: 'Fake profile',
      reportReasonOther: 'Something else',
      reportDetails: 'Anything you want to add (optional)',
      reportSubmit: 'Report and block',
      reportDone: 'Done. They can no longer see or contact you.',
    },
    meetup: {
      meetCta: '\u{1F44B} We\u2019re meeting up',
      waitingOnOther: (name: string) => `Waiting for ${name} to confirm you\u2019ve met.`,
      otherProposed: (name: string) => `${name} says you\u2019ve met up.`,
      confirmMeet: 'Confirm',
      codeLabel: 'Meet-up code',
      showAtBar: 'Show this code at the bar.',
      perkPrefix: 'Show it at the bar:',
      matchCheer: (pct: number) =>
        `What a match. To celebrate, ${pct}% off the venue's list \u2014 just below.`,
      matchCheerNoDiscount: 'What a match. Show this code at the bar.',
      offerCta: 'Treat them to something',
      offerTitle: (name: string) => `Buy ${name} something`,
      offerSubtitle: 'Straight from the venue\u2019s list. Pay at the bar as usual.',
      loadingMenu: 'Loading the list\u2026',
      noMenu: 'This venue hasn\u2019t added its list yet.',
      youOffered: (name: string) => `You\u2019re treating ${name}`,
      offeredYou: (name: string) => `${name} is treating you`,
      markReceived: 'Served',
      cancel: 'Cancel',
      served: 'Served \u2014 enjoy.',
      voucherLabel: 'Show at the bar',
      discountLine: (pct: number) => `${pct}% off the venue\u2019s list`,
      andAlso: 'And:',
      offerSubtitleDiscount: (pct: number) =>
        `Straight from the venue\u2019s list, ${pct}% off. Pay at the bar as usual.`,
      amountToCharge: 'Amount to charge',
      insteadOf: 'instead of',
      voucherHint: 'Show this code at the bar. Nothing to type in \u2014 they apply the discount and serve.',
      voucherConfirm: 'Arrived? Tap Served to get your discount.',
      awaitingGiver: 'Waiting for them to confirm it was served.',
      close: 'Close',
    },
    matches: {
      title: 'Messages',
      messagesHeading: 'Messages',
      noMatches: "No conversations yet. Write to someone at a venue you're both in.",
      backTo: '← Back to',
    },
    profile: {
      linkedinLink: 'LinkedIn profile ↗',
      connections: 'Connections',
      notCheckedIn: 'Not checked in',
      currentVenue: 'Current venue',
      visibleHere: 'Visible here',
      visibleOn: 'Others at your venue can see you.',
      visibleOff: "You're invisible in People Here.",
      leaveVenue: 'Leave venue',
      editDetails: 'Edit my profile',
      signOut: 'Sign out',
    },
  },
  fr: {
    intentions: { dating: 'Dating', business: 'Business', social: 'Social', friends: 'Avec des amis', looking: 'Juste curieux' },
    filters: { everyone: 'Tout le monde' },
    login: {
      eyebrow: 'Connexion',
      title: 'Entrez dans la salle.',
      subtitle: 'Nous vous envoyons un code par email.',
      emailPlaceholder: 'vous@exemple.com',
      sendCode: 'Envoyer le code',
      sending: 'Envoi…',
      codeSentTo: 'Vérifiez',
      codePlaceholder: 'Code',
      continue: 'Continuer',
      verifying: 'Vérification…',
      useOtherEmail: 'Utiliser un autre email',
      back: '← Retour',
    },
    onboarding: {
      eyebrowNew: 'Bienvenue',
      eyebrowEdit: 'Modifier le profil',
      titleNew: 'Quelques mots sur vous.',
      titleEdit: 'Mettez à jour vos informations.',
      subtitle: 'Moins de 30 secondes. Rien n\u2019est public tant que vous n\u2019avez pas rejoint une salle.',
      photoHint: 'Une vraie photo récente de votre visage.',
      firstName: 'Prénom',
      age: 'Âge (18 ans minimum)',
      ageInvalide: 'Lucky est réservé aux majeurs. Indiquez votre âge — 18 ans ou plus.',
      city: 'Ville',
      job: 'Métier / entreprise',
      bio: 'Courte bio (optionnel)',
      linkedin: 'Profil LinkedIn (optionnel)',
      whatFor: 'Vous êtes ici pour quoi ?',
      continueBtn: 'Continuer',
      saveBtn: 'Enregistrer',
      saving: 'Enregistrement…',
      almostThere: 'Presque terminé — il ne reste qu\u2019à confirmer que c\u2019est bien vous.',
      required: 'Ajoutez votre prénom et au moins une raison de votre présence.',
      interests: 'Centres d\u2019intérêt (optionnel)',
      morePhotos: 'Plus de photos (optionnel)',
      addPhoto: 'Ajouter',
    },
    room: {
      leave: 'Quitter la salle',
      stillHere: 'Toujours là ?',
      yesStillHere: 'Oui, je suis toujours là',
      noOneHere: 'Personne ne correspond à ce filtre pour le moment. Revenez bientôt.',
      wave: 'ÉCRIRE',
      waved: 'OUVERTURE…',
      waveBack: 'RÉPONDRE',
      wavedAtYou: 'Vous a écrit',
      leftMessage: 'Vous avez quitté',
      rejoin: 'Rejoindre',
    },
    nav: { messages: 'Messages', profile: 'Profil' },
    join: {
      title: 'Qui est là, ce soir',
      cta: 'Voir qui est là',
      subtitle: (venue: string) =>
        `Votre téléphone confirme que vous êtes bien ${auLieu(venue)} — c’est tout ce qui vous sépare de la salle. Votre position n’est ni enregistrée, ni montrée à personne.`,
      promptHint: 'Votre téléphone va demander l’autorisation — touchez « Autoriser ».',
      promptFort: {
        inApp: 'Vous êtes dans une autre application, qui ne peut pas partager votre position. Touchez le bouton ⋯ et choisissez « Ouvrir dans le navigateur ».',
        iosSafari: 'Votre téléphone va afficher une fenêtre. Touchez « Autoriser », pas « Refuser ».',
        iosChrome: 'Votre téléphone va afficher une fenêtre. Touchez « Autoriser », pas « Refuser ».',
        iosAutre: 'Votre téléphone va afficher une fenêtre. Touchez « Autoriser », pas « Refuser ».',
        androidChrome: 'Votre téléphone va afficher une fenêtre. Touchez « Pendant l’utilisation de l’application ».',
        desktop: 'Votre navigateur va demander la position. Cliquez « Autoriser ».',
      },
      promptPourquoi: 'Uniquement pour vérifier que vous êtes bien dans le lieu. Votre position n’est pas enregistrée, et n’est montrée à personne.',
      copierLien: 'Copier le lien',
      suivreInstagram: 'Suivre sur Instagram',
      lienCopie: 'Lien copié — collez-le dans Safari ou Chrome',
      confirming: 'Confirmation…',
      outOfRange: (venue: string) => `Vous ne semblez pas assez proche ${duLieu(venue)} pour l'instant. Rapprochez-vous et réessayez.`,
      outOfRangeDistance: (metres: number) => `Votre téléphone vous situe à environ ${metres} m du lieu.`,
      noGeoSupport: 'Votre navigateur ne supporte pas la localisation — essayez un autre appareil.',
      needsLocation: 'La localisation est désactivée. Vérifiez les réglages de votre navigateur ou de votre téléphone (Confidentialité → Position) et autorisez-la pour ce site, puis réessayez.',
      locationHelpTitle: 'La localisation est désactivée',
      locationHelpBody: 'Nous ne pouvons pas ouvrir vos réglages à votre place — aucun site web ne le peut, sur aucun téléphone, pour des raisons de sécurité. Suivez ces étapes, puis revenez ici.',
      locationHelpRetry: 'J\u2019ai activé — recharger la page',
      locationHelpReload: 'La page doit être rechargée pour que le navigateur voie la nouvelle autorisation — réessayer seul ne suffit pas.',
      locationSteps: {
        inApp: ['Vous avez ouvert cette page dans une autre application (Instagram, Facebook, WhatsApp…)', 'Touchez le bouton ⋯ ou ↗ dans un coin de l’écran', 'Choisissez « Ouvrir dans le navigateur » — Safari ou Chrome', 'Réessayez depuis là'],
        iosSafari: ['Touchez le bouton ⋯ dans la barre d’adresse', 'Descendez tout en bas, touchez Position', 'Choisissez « Demander »', 'Rechargez la page, puis touchez Autoriser'],
        iosChrome: ['Ouvrez l’app Réglages', 'Descendez et touchez Chrome', 'Touchez Position et choisissez « Lorsque l’app est active »', 'Revenez ici et rechargez la page'],
        iosAutre: ['Ouvrez l’app Réglages', 'Descendez et touchez le navigateur que vous utilisez', 'Touchez Position et choisissez « Lorsque l’app est active »', 'Revenez ici et rechargez la page'],
        androidChrome: ['Appuyez sur l’icône ⓘ ou cadenas à côté de la barre d’adresse', 'Appuyez sur Autorisations (ou Paramètres du site)', 'Réglez Position sur Autoriser', 'Rechargez la page'],
        desktop: ['Cliquez sur l’icône cadenas ou ⓘ dans la barre d’adresse', 'Trouvez Position dans les autorisations du site', 'Réglez sur Autoriser', 'Rechargez la page'],
      },
      genericError: 'Une erreur est survenue. Réessayez.',
      peopleHere: (count: number, open: number) => `${count} personnes présentes · ${open} ouvertes à la rencontre`,
      termsPrefix: "Je certifie avoir 18 ans ou plus, et j'accepte les",
      termsLink: "Conditions d'Utilisation",
      termsAnd: 'et la',
      privacyLink: 'Politique de Confidentialité',
      poweredBy: 'Propulsé par Lucky',
      termsRequired: "Merci de confirmer votre majorité et d'accepter les Conditions d'Utilisation pour continuer.",
      enableNotifications: 'Être notifié des nouveaux messages',
      notificationsEnabled: 'Notifications activées',
      iosInstallTitle: 'Ne ratez aucun message',
      iosInstallBody: (venue: string) =>
        `Ajoutez ${venue} à votre écran d’accueil pour être notifié — appuyez sur le bouton Partager ci-dessous, puis « Sur l’écran d’accueil ».`,
      iosInstallDismiss: 'Plus tard',
    },
    suivre: {
      label: (venue: string) => `Je veux recevoir les actualités ${duLieu(venue)}`,
      aide: (venue: string) =>
        `${venue} recevra votre adresse e-mail et pourra vous écrire à propos de ses actualités. C'est facultatif, et vous pouvez arrêter à tout moment, ici même.`,
      actif: (venue: string) => `Vous suivez ${venue}.`,
      retirer: 'Ne plus suivre',
      erreur: "L'enregistrement a échoué. Réessayez.",
    },
    chat: {
      placeholder: 'Écrire un message…',
      send: 'Envoyer',
      report: 'Signaler',
      block: 'Bloquer',
      justMatched: 'Vous devriez vous rencontrer.',
      justMatchedBody: (venue: string) => `Vous êtes tous les deux ${auLieu(venue)}. Dites bonjour.`,
      dismiss: 'Fermer',
      suggestOpener: '✨ Suggérer un message',
      suggesting: 'Réflexion…',
      didYouMeet: (name: string) => `Avez-vous rencontré ${name} ?`,
      yes: 'Oui',
      no: 'Pas encore',
      thanksFeedback: 'Merci pour votre retour !',
      blocked: 'Utilisateur bloqué.',
      reported: 'Merci — nous allons examiner ce signalement.',
      reportProfile: 'Signaler ce profil',
      reportTitle: 'Signaler et bloquer',
      reportIntro: 'Cette personne ne vous verra plus et ne pourra plus vous contacter. Chaque signalement est examiné.',
      reportReasonCsae: 'Une photo montrant un mineur dans un contexte sexuel',
      reportReasonNcii: "Une photo intime d'une personne diffusée sans son accord",
      reportReasonInappropriate: 'Comportement déplacé',
      reportReasonHarassment: 'Harcèlement ou insultes',
      reportReasonFake: 'Faux profil',
      reportReasonOther: 'Autre chose',
      reportDetails: 'Ce que vous voulez ajouter (facultatif)',
      reportSubmit: 'Signaler et bloquer',
      reportDone: 'C\u2019est fait. Cette personne ne vous voit plus et ne peut plus vous contacter.',
    },
    meetup: {
      meetCta: '\u{1F44B} On se rencontre',
      waitingOnOther: (name: string) => `En attente de la confirmation de ${name}.`,
      otherProposed: (name: string) => `${name} indique que vous vous \u00eates rencontr\u00e9s.`,
      confirmMeet: 'Confirmer',
      codeLabel: 'Code rencontre',
      showAtBar: 'Montrez ce code au bar.',
      perkPrefix: 'Montrez-le au bar :',
      matchCheer: (pct: number) =>
        `Quel match ! Pour f\u00eater \u00e7a, ${pct} % de remise sur la carte du lieu \u2014 c\u2019est juste en dessous.`,
      matchCheerNoDiscount: 'Quel match ! Montrez ce code au bar.',
      offerCta: 'Lui offrir quelque chose',
      offerTitle: (name: string) => `Offrir quelque chose \u00e0 ${name}`,
      offerSubtitle: 'Directement dans la carte du lieu. R\u00e8glement au bar, comme d\u2019habitude.',
      loadingMenu: 'Chargement de la carte\u2026',
      noMenu: 'Ce lieu n\u2019a pas encore renseign\u00e9 sa carte.',
      youOffered: (name: string) => `Vous offrez quelque chose \u00e0 ${name}`,
      offeredYou: (name: string) => `${name} vous offre quelque chose`,
      markReceived: 'Servi',
      cancel: 'Annuler',
      served: 'Servi \u2014 bonne d\u00e9gustation.',
      voucherLabel: '\u00c0 montrer au bar',
      discountLine: (pct: number) => `${pct} % de remise sur la carte du lieu`,
      andAlso: 'Et :',
      offerSubtitleDiscount: (pct: number) =>
        `Directement dans la carte du lieu, ${pct}% de remise. R\u00e8glement au bar, comme d\u2019habitude.`,
      amountToCharge: '\u00c0 encaisser',
      insteadOf: 'au lieu de',
      voucherHint: 'Montrez ce code au bar. Rien \u00e0 saisir \u2014 il applique la remise et sert.',
      voucherConfirm: 'C\u2019est arriv\u00e9 ? Appuyez sur Servi pour b\u00e9n\u00e9ficier de votre remise.',
      awaitingGiver: 'En attente de confirmation par la personne qui offre.',
      close: 'Fermer',
    },
    matches: {
      title: 'Messages',
      messagesHeading: 'Messages',
      noMatches: 'Aucune conversation pour l\u2019instant. Écrivez à quelqu\u2019un dans un lieu que vous partagez.',
      backTo: '← Retour à',
    },
    profile: {
      linkedinLink: 'Profil LinkedIn ↗',
      connections: 'Connexions',
      notCheckedIn: 'Pas dans une salle',
      currentVenue: 'Salle actuelle',
      visibleHere: 'Visible ici',
      visibleOn: 'Les autres personnes de votre salle peuvent vous voir.',
      visibleOff: 'Vous êtes invisible dans la liste des présents.',
      leaveVenue: 'Quitter la salle',
      editDetails: 'Modifier mon profil',
      signOut: 'Se déconnecter',
    },
  },
  es: {
    intentions: { dating: 'Citas', business: 'Negocios', social: 'Social', friends: 'Con amigos', looking: 'Solo mirando' },
    filters: { everyone: 'Todos' },
    login: {
      eyebrow: 'Iniciar sesión',
      title: 'Entra a la sala.',
      subtitle: 'Te enviaremos un código por email.',
      emailPlaceholder: 'tu@ejemplo.com',
      sendCode: 'Enviar código',
      sending: 'Enviando…',
      codeSentTo: 'Revisa',
      codePlaceholder: 'Código',
      continue: 'Continuar',
      verifying: 'Verificando…',
      useOtherEmail: 'Usar otro email',
      back: '← Volver',
    },
    onboarding: {
      eyebrowNew: 'Bienvenido',
      eyebrowEdit: 'Editar perfil',
      titleNew: 'Cuéntanos un poco sobre ti.',
      titleEdit: 'Actualiza tus datos.',
      subtitle: 'Menos de 30 segundos. Nada aquí es público hasta que te unas a una sala.',
      photoHint: 'Una foto real y reciente de tu cara.',
      firstName: 'Nombre',
      age: 'Edad (18+)',
      ageInvalide: 'Lucky es solo para mayores de edad. Indica tu edad — 18 o más.',
      city: 'Ciudad',
      job: 'Trabajo / empresa',
      bio: 'Biografía corta (opcional)',
      linkedin: 'Perfil de LinkedIn (opcional)',
      whatFor: '¿Qué buscas aquí?',
      continueBtn: 'Continuar',
      saveBtn: 'Guardar cambios',
      saving: 'Guardando…',
      almostThere: 'Ya casi — solo necesitamos confirmar que eres tú.',
      required: 'Añade tu nombre y al menos una razón de tu visita.',
      interests: 'Intereses (opcional)',
      morePhotos: 'Más fotos (opcional)',
      addPhoto: 'Añadir',
    },
    room: {
      leave: 'Salir de la sala',
      stillHere: '¿Sigues aquí?',
      yesStillHere: 'Sí, sigo aquí',
      noOneHere: 'Nadie coincide con este filtro ahora mismo. Vuelve pronto.',
      wave: 'ESCRIBIR',
      waved: 'ABRIENDO…',
      waveBack: 'RESPONDER',
      wavedAtYou: 'Te escribió',
      leftMessage: 'Has salido de',
      rejoin: 'Volver a entrar',
    },
    nav: { messages: 'Mensajes', profile: 'Perfil' },
    join: {
      title: 'Quién está aquí esta noche',
      cta: 'Ver quién está aquí',
      subtitle: (venue: string) =>
        `Tu teléfono confirma que estás en ${venue} — es lo único que te separa de la sala. Tu posición no se guarda ni se muestra a nadie.`,
      promptHint: 'Tu teléfono te pedirá permiso — toca «Permitir».',
      promptFort: {
        inApp: 'Estás dentro de otra aplicación, que no puede compartir tu ubicación. Toca el botón ⋯ y elige «Abrir en el navegador».',
        iosSafari: 'Tu teléfono va a mostrar una ventana. Toca «Permitir», no «No permitir».',
        iosChrome: 'Tu teléfono va a mostrar una ventana. Toca «Permitir», no «No permitir».',
        iosAutre: 'Tu teléfono va a mostrar una ventana. Toca «Permitir», no «No permitir».',
        androidChrome: 'Tu teléfono va a mostrar una ventana. Toca «Mientras se usa la aplicación».',
        desktop: 'Tu navegador pedirá la ubicación. Haz clic en «Permitir».',
      },
      promptPourquoi: 'Solo para comprobar que estás en el local. Tu posición no se guarda y no se muestra a nadie.',
      copierLien: 'Copiar el enlace',
      suivreInstagram: 'Seguir en Instagram',
      lienCopie: 'Enlace copiado — pégalo en Safari o Chrome',
      confirming: 'Confirmando…',
      outOfRange: (venue: string) => `Parece que no estás lo bastante cerca de ${venue} todavía. Acércate y vuelve a intentarlo.`,
      outOfRangeDistance: (metros: number) => `Tu teléfono te sitúa a unos ${metros} m del local.`,
      noGeoSupport: 'Tu navegador no soporta la localización — prueba con otro dispositivo.',
      needsLocation: 'La ubicación está desactivada. Revisa los ajustes de tu navegador o teléfono (Privacidad → Ubicación) y actívala para este sitio, luego inténtalo de nuevo.',
      locationHelpTitle: 'La ubicación está desactivada',
      locationHelpBody: 'No podemos abrir tus ajustes por ti — ningún sitio web puede, en ningún teléfono, por razones de seguridad. Sigue estos pasos y vuelve aquí.',
      locationHelpRetry: 'Ya la activé — recargar la página',
      locationHelpReload: 'Hay que recargar la página para que el navegador vea el nuevo permiso — reintentar por sí solo no basta.',
      locationSteps: {
        inApp: ['Has abierto esta página dentro de otra app (Instagram, Facebook, WhatsApp…)', 'Toca el botón ⋯ o ↗ en una esquina', 'Elige «Abrir en el navegador» — Safari o Chrome', 'Inténtalo de nuevo desde ahí'],
        iosSafari: ['Toca el botón ⋯ en la barra de direcciones', 'Baja del todo y toca Ubicación', 'Elige «Preguntar»', 'Recarga la página y toca Permitir'],
        iosChrome: ['Abre la app Ajustes', 'Baja y toca Chrome', 'Toca Ubicación y elige «Al usar la app»', 'Vuelve aquí y recarga la página'],
        iosAutre: ['Abre la app Ajustes', 'Baja y toca el navegador que estás usando', 'Toca Ubicación y elige «Al usar la app»', 'Vuelve aquí y recarga la página'],
        androidChrome: ['Toca el icono ⓘ o candado junto a la barra de direcciones', 'Toca Permisos (o Ajustes del sitio)', 'Pon Ubicación en Permitir', 'Recarga la página'],
        desktop: ['Haz clic en el icono de candado o ⓘ en la barra de direcciones', 'Busca Ubicación en los permisos del sitio', 'Ponlo en Permitir', 'Recarga la página'],
      },
      genericError: 'Algo salió mal. Inténtalo de nuevo.',
      peopleHere: (count: number, open: number) => `${count} personas aquí · ${open} abiertas a conocer gente`,
      termsPrefix: 'Confirmo que tengo 18 años o más, y acepto los',
      termsLink: 'Términos de Uso',
      termsAnd: 'y la',
      privacyLink: 'Política de Privacidad',
      poweredBy: 'Con tecnología de Lucky',
      termsRequired: 'Acepta los Términos de Uso para continuar.',
      enableNotifications: 'Recibir avisos de saludos y mensajes',
      notificationsEnabled: 'Notificaciones activadas',
      iosInstallTitle: 'No te pierdas ningún saludo o mensaje',
      iosInstallBody: (venue: string) =>
        `Añade ${venue} a tu pantalla de inicio para recibir avisos — toca el botón Compartir de abajo y luego "Añadir a pantalla de inicio".`,
      iosInstallDismiss: 'Más tarde',
    },
    suivre: {
      label: (venue: string) => `Quiero recibir las novedades de ${venue}`,
      aide: (venue: string) =>
        `${venue} recibirá tu correo electrónico y podrá escribirte sobre sus novedades. Es opcional y puedes dejar de recibirlas cuando quieras, aquí mismo.`,
      actif: (venue: string) => `Sigues a ${venue}.`,
      retirer: 'Dejar de seguir',
      erreur: 'No se pudo guardar. Inténtalo de nuevo.',
    },
    chat: {
      placeholder: 'Escribe un mensaje…',
      send: 'Enviar',
      report: 'Reportar',
      block: 'Bloquear',
      justMatched: 'Deberíais conoceros.',
      justMatchedBody: (venue: string) => `Ambos estáis en ${venue}. Saluda.`,
      dismiss: 'Cerrar',
      suggestOpener: '✨ Sugerir un mensaje',
      suggesting: 'Pensando…',
      didYouMeet: (name: string) => `¿Conociste a ${name}?`,
      yes: 'Sí',
      no: 'Aún no',
      thanksFeedback: '¡Gracias por avisarnos!',
      blocked: 'Usuario bloqueado.',
      reported: 'Gracias — lo revisaremos.',
      reportProfile: 'Reportar este perfil',
      reportTitle: 'Reportar y bloquear',
      reportIntro: 'Esta persona ya no te verá ni podrá contactarte. Revisamos cada reporte.',
      reportReasonCsae: 'Una foto que muestra a un menor en un contexto sexual',
      reportReasonNcii: 'Una foto íntima de alguien difundida sin su consentimiento',
      reportReasonInappropriate: 'Comportamiento inapropiado',
      reportReasonHarassment: 'Acoso o insultos',
      reportReasonFake: 'Perfil falso',
      reportReasonOther: 'Otra cosa',
      reportDetails: 'Lo que quieras añadir (opcional)',
      reportSubmit: 'Reportar y bloquear',
      reportDone: 'Hecho. Ya no te ve ni puede contactarte.',
    },
    meetup: {
      meetCta: '\u{1F44B} Nos encontramos',
      waitingOnOther: (name: string) => `Esperando que ${name} lo confirme.`,
      otherProposed: (name: string) => `${name} dice que os hab\u00e9is encontrado.`,
      confirmMeet: 'Confirmar',
      codeLabel: 'C\u00f3digo de encuentro',
      showAtBar: 'Ense\u00f1a este c\u00f3digo en la barra.',
      perkPrefix: 'Ens\u00e9\u00f1alo en la barra:',
      matchCheer: (pct: number) =>
        `\u00a1Vaya match! Para celebrarlo, ${pct} % de descuento en la carta del local \u2014 justo debajo.`,
      matchCheerNoDiscount: '\u00a1Vaya match! Ense\u00f1a este c\u00f3digo en la barra.',
      offerCta: 'Invitarle a algo',
      offerTitle: (name: string) => `Invitar algo a ${name}`,
      offerSubtitle: 'Directo de la carta del local. Se paga en la barra, como siempre.',
      loadingMenu: 'Cargando la carta\u2026',
      noMenu: 'Este local a\u00fan no ha a\u00f1adido su carta.',
      youOffered: (name: string) => `Invitas algo a ${name}`,
      offeredYou: (name: string) => `${name} te invita a algo`,
      markReceived: 'Servido',
      cancel: 'Cancelar',
      served: 'Servido \u2014 que aproveche.',
      voucherLabel: 'Ense\u00f1ar en la barra',
      discountLine: (pct: number) => `${pct} % de descuento en la carta del local`,
      andAlso: 'Y:',
      offerSubtitleDiscount: (pct: number) =>
        `Directo de la carta del local, ${pct}% de descuento. Se paga en la barra, como siempre.`,
      amountToCharge: 'A cobrar',
      insteadOf: 'en vez de',
      voucherHint: 'Ense\u00f1a este c\u00f3digo en la barra. Nada que teclear \u2014 aplican el descuento y sirven.',
      voucherConfirm: '\u00bfYa lleg\u00f3? Pulsa Servido para disfrutar de tu descuento.',
      awaitingGiver: 'Esperando la confirmaci\u00f3n de quien invita.',
      close: 'Cerrar',
    },
    matches: {
      title: 'Mensajes',
      messagesHeading: 'Mensajes',
      noMatches: 'Aún no tienes conversaciones. Escribe a alguien en un lugar que compartís.',
      backTo: '← Volver a',
    },
    profile: {
      linkedinLink: 'Perfil de LinkedIn ↗',
      connections: 'Conexiones',
      notCheckedIn: 'No estás en ninguna sala',
      currentVenue: 'Sala actual',
      visibleHere: 'Visible aquí',
      visibleOn: 'Otras personas en tu sala pueden verte.',
      visibleOff: 'Eres invisible en la lista de presentes.',
      leaveVenue: 'Salir de la sala',
      editDetails: 'Editar mi perfil',
      signOut: 'Cerrar sesión',
    },
  },
};

export type ConsumerCopy = (typeof copie)['en'];

export const consumerCopy: Record<ConsumerLang, ConsumerCopy> = copie;
