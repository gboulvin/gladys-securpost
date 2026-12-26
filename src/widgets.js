// Dashboard widget: mailbox status (live tiles + a refresh button).

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { FEATURE, getLastRead, mailbox } from './devices/mailbox.js';

const logger = createLogger({ name: 'widgets' });

export const MAILBOX_STATUS_WIDGET = 'mailbox_status';
const ACTIONS = { REFRESH: 'refresh' };

export const WIDGETS = {
  [MAILBOX_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${MAILBOX_STATUS_WIDGET}`);
      if (!isConfigured(config)) {
        return {
          ttl_seconds: 300,
          components: [
            {
              type: 'text',
              text: {
                en: 'Fill in the SecurPost API token and mailbox id in the integration settings.',
                fr: "Renseignez le jeton d'API et l'identifiant de boîte SecurPost dans la configuration.",
                de: 'Tragen Sie API-Token und Briefkasten-ID von SecurPost in den Einstellungen ein.',
                es: 'Indique el token de API y el id del buzón de SecurPost en la configuración.',
              },
              variant: 'body',
            },
          ],
        };
      }
      const last = getLastRead();
      return {
        ttl_seconds: 300,
        components: [
          {
            type: 'value',
            label: { en: 'Mail', fr: 'Courrier', de: 'Post', es: 'Correo' },
            icon: 'mail',
            device_feature: mailbox.featureId(gladys, config, FEATURE.MAIL),
          },
          {
            type: 'value',
            label: { en: 'Battery', fr: 'Batterie', de: 'Batterie', es: 'Batería' },
            icon: 'battery',
            device_feature: mailbox.featureId(gladys, config, FEATURE.BATTERY),
          },
          {
            type: 'status',
            items: [
              {
                label: {
                  en: 'Last check',
                  fr: 'Dernière lecture',
                  de: 'Letzte Prüfung',
                  es: 'Última lectura',
                },
                icon: 'clock',
                value: last ? last.at.slice(11, 16) + ' UTC' : '-',
                color: last ? WIDGET_COLORS.NEUTRAL : WIDGET_COLORS.WARNING,
              },
            ],
          },
          {
            type: 'button',
            label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config, fetchImpl }) {
      logger.info(`onWidgetAction <- ${MAILBOX_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await mailbox.read(gladys, config, { emitEvents: false, fetchImpl });
        return {
          en: 'Mailbox refreshed.',
          fr: 'Boîte actualisée.',
          de: 'Briefkasten aktualisiert.',
          es: 'Buzón actualizado.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
