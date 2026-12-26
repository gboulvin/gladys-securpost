// Dashboard widget: mailbox status (live tiles + a refresh button).

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { findBlueprintByDevice } from './devices/index.js';
import { FEATURE, mailbox } from './devices/mailbox.js';

const logger = createLogger({ name: 'widgets' });

export const MAILBOX_STATUS_WIDGET = 'mailbox_status';
const ACTIONS = { REFRESH: 'refresh' };

const CONTENT_TEXTS = {
  letter: { en: 'Letter', fr: 'Lettre', de: 'Brief', es: 'Carta' },
  parcel: { en: 'Parcel', fr: 'Colis', de: 'Paket', es: 'Paquete' },
  empty: { en: 'Empty', fr: 'Vide', de: 'Leer', es: 'Vacío' },
  unknown: { en: 'Unknown', fr: 'Inconnu', de: 'Unbekannt', es: 'Desconocido' },
};

const message = (text) => ({
  ttl_seconds: 300,
  components: [{ type: 'text', text, variant: 'body' }],
});

/** The mailbox chosen in the widget, else the first one added to Gladys. */
function selectDevice(gladys, settings) {
  return (
    settings?.device ||
    gladys.devices.find((device) => findBlueprintByDevice(gladys, device))?.external_id
  );
}

export const WIDGETS = {
  [MAILBOX_STATUS_WIDGET]: {
    async get(gladys, { settings, context }) {
      logger.debug(`onWidgetGet <- ${MAILBOX_STATUS_WIDGET}`);
      if (!context.session.isConfigured()) {
        return message({
          en: 'Fill in the SecurPost access token in the integration settings.',
          fr: "Renseignez le jeton d'accès SecurPost dans la configuration de l'intégration.",
          de: 'Tragen Sie das SecurPost-Zugriffstoken in den Einstellungen der Integration ein.',
          es: 'Indique el token de acceso de SecurPost en la configuración de la integración.',
        });
      }
      const device = selectDevice(gladys, settings);
      if (!device) {
        return message({
          en: 'Add your mailbox from the Discovery tab of the integration.',
          fr: "Ajoutez votre boîte depuis l'onglet Découverte de l'intégration.",
          de: 'Fügen Sie Ihren Briefkasten im Tab „Entdecken“ der Integration hinzu.',
          es: 'Añada su buzón desde la pestaña Descubrimiento de la integración.',
        });
      }
      const last = context.lastReads.get(device);
      const items = [
        {
          label: {
            en: 'Last check',
            fr: 'Dernière lecture',
            de: 'Letzte Prüfung',
            es: 'Última lectura',
          },
          icon: 'clock',
          value: last ? `${last.at.slice(11, 16)} UTC` : '-',
          color: last ? WIDGET_COLORS.NEUTRAL : WIDGET_COLORS.WARNING,
        },
      ];
      if (last?.content) {
        items.unshift({
          label: {
            en: 'Last detected',
            fr: 'Dernière détection',
            de: 'Zuletzt erkannt',
            es: 'Última detección',
          },
          icon: 'package',
          value: CONTENT_TEXTS[last.content],
          color: WIDGET_COLORS.INFO,
        });
      }
      if (last?.disconnected) {
        items.push({
          label: { en: 'Mailbox', fr: 'Boîte', de: 'Briefkasten', es: 'Buzón' },
          icon: 'wifi-off',
          value: { en: 'Disconnected', fr: 'Déconnectée', de: 'Getrennt', es: 'Desconectado' },
          color: WIDGET_COLORS.DANGER,
        });
      }
      return {
        ttl_seconds: 300,
        components: [
          {
            type: 'value',
            label: { en: 'Mail waiting', fr: 'Courriers', de: 'Post', es: 'Correos' },
            icon: 'mail',
            device_feature: `${device}:${FEATURE.COUNT}`,
          },
          {
            type: 'value',
            label: { en: 'Battery', fr: 'Batterie', de: 'Batterie', es: 'Batería' },
            icon: 'battery',
            device_feature: `${device}:${FEATURE.BATTERY}`,
          },
          { type: 'status', items },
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

    async action(gladys, { actionKey, settings, context }) {
      logger.info(`onWidgetAction <- ${MAILBOX_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await mailbox.read(gladys, context, selectDevice(gladys, settings), { emitEvents: false });
        refreshWidgets(gladys);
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
