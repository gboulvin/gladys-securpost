# SecurPost

Connect your Securpost smart mailbox to Gladys

An external integration for [Gladys Assistant](https://gladysassistant.com), built with the official SDK [`@gladysassistant/integration-sdk`](https://github.com/GladysAssistant/integration-sdk-js) (`^0.16.1`), from the [official JavaScript template](https://github.com/GladysAssistant/integration-template-js).

> Status: the code is complete, but SecurPost has not registered an OAuth client for Gladys yet. Without it, users need an access token they have no documented way to get. See [SecurPost sign-in](#securpost-sign-in).

## Install

From Gladys: **Integrations** → external integrations store → **SecurPost** → **Install**.

User documentation: [English](docs/en.md) · [Français](docs/fr.md) · [Deutsch](docs/de.md) · [Español](docs/es.md).

## Develop

```bash
npm install
npm test
npm run lint
npm run format:check
```

Edit in the browser: https://github.dev/gboulvin/gladys-securpost · Open in a codespace: https://codespaces.new/gboulvin/gladys-securpost

The Docker image is published by the **Release** workflow as `ghcr.io/gboulvin/gladys-securpost:<version>`. SDK reference: [SDK README](https://github.com/GladysAssistant/integration-sdk-js#readme). Manifest and release process: [template README](https://github.com/GladysAssistant/integration-template-js#readme).

## SecurPost sign-in

The SecurPost API uses OAuth 2 (authorization code with PKCE, public client). The sign-in is implemented and tested in `src/session.js`, but turned off: it needs a client id that only SecurPost can create. The one of the [official Home Assistant integration](https://github.com/NovleeSAS/securpost-integration-ha) is reserved to it.

What to ask SecurPost for: a public client for Gladys, the scopes `openid mailbox:read events:read offline_access`, and the redirect URI used by Gladys.

To turn it on once the client exists:

1. set `OAUTH_CLIENT_ID` in `src/session.js`;
2. add this field to `config_schema` in the manifest, before `api_token` (`test/manifest.test.js` checks that the two go together);
3. update the four `docs/*.md` files and the `intro` section of the manifest.

```json
{
  "key": "account",
  "type": "oauth2",
  "label": {
    "en": "SecurPost account",
    "fr": "Compte SecurPost",
    "de": "SecurPost-Konto",
    "es": "Cuenta de SecurPost"
  }
}
```

## License

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)
