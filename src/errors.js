// Errors the user can act on. `message` is English (the SDK relays a thrown
// error as a plain string); `texts` carries the four languages, for the
// connection status, which accepts a multi-language object.

const TEXTS = {
  not_configured: {
    en: 'SecurPost is not configured: fill in the access token.',
    fr: "SecurPost n'est pas configuré : renseignez le jeton d'accès.",
    de: 'SecurPost ist nicht konfiguriert: Tragen Sie das Zugriffstoken ein.',
    es: 'SecurPost no está configurado: indique el token de acceso.',
  },
  auth: {
    en: 'SecurPost refused the access token: it is invalid or has expired.',
    fr: "SecurPost a refusé le jeton d'accès : il est invalide ou a expiré.",
    de: 'SecurPost hat das Zugriffstoken abgelehnt: Es ist ungültig oder abgelaufen.',
    es: 'SecurPost ha rechazado el token de acceso: no es válido o ha caducado.',
  },
  unavailable: {
    en: 'The SecurPost cloud cannot be reached, the integration will try again.',
    fr: "Le cloud SecurPost est injoignable, l'intégration va réessayer.",
    de: 'Die SecurPost-Cloud ist nicht erreichbar, die Integration versucht es erneut.',
    es: 'No se puede acceder a la nube de SecurPost, la integración volverá a intentarlo.',
  },
  not_found: {
    en: 'This mailbox is not in your SecurPost account.',
    fr: "Cette boîte n'est pas dans votre compte SecurPost.",
    de: 'Dieser Briefkasten ist nicht in Ihrem SecurPost-Konto.',
    es: 'Este buzón no está en su cuenta de SecurPost.',
  },
  choose_mailbox: {
    en: 'Your account does not have exactly one mailbox: choose the mailbox to read.',
    fr: "Votre compte n'a pas exactement une boîte : choisissez la boîte à lire.",
    de: 'Ihr Konto hat nicht genau einen Briefkasten: Wählen Sie den Briefkasten aus.',
    es: 'Su cuenta no tiene exactamente un buzón: elija el buzón que desea leer.',
  },
  oauth_unavailable: {
    en: 'The SecurPost sign-in is not available yet for Gladys.',
    fr: "La connexion au compte SecurPost n'est pas encore disponible pour Gladys.",
    de: 'Die SecurPost-Anmeldung ist für Gladys noch nicht verfügbar.',
    es: 'El inicio de sesión de SecurPost aún no está disponible para Gladys.',
  },
  oauth_state: {
    en: 'The SecurPost sign-in expired, start it again.',
    fr: 'La connexion à SecurPost a expiré, recommencez.',
    de: 'Die SecurPost-Anmeldung ist abgelaufen, starten Sie sie erneut.',
    es: 'El inicio de sesión de SecurPost ha caducado, vuelva a empezar.',
  },
};

export class SecurPostError extends Error {
  /**
   * @param {keyof TEXTS} code
   * @param {string} [detail] technical detail for the logs, never a secret
   */
  constructor(code, detail) {
    super(detail ? `${TEXTS[code].en} (${detail})` : TEXTS[code].en);
    this.name = 'SecurPostError';
    this.code = code;
    this.texts = TEXTS[code];
  }
}
