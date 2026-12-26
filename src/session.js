// Access to the SecurPost account: which token to send, and the OAuth2
// sign-in (authorization code + PKCE, public client, rotating refresh token).
//
// The endpoints and scopes are the ones of the official Home Assistant
// integration (NovleeSAS/securpost-integration-ha), which signs in with its own
// client id. SecurPost must register one for Gladys: until then
// OAUTH_CLIENT_ID is empty, the manifest has no "Connect" button, and the user
// pastes an access token. See "SecurPost sign-in" in README.md to turn it on.

import { createHash, randomBytes } from 'node:crypto';
import { createLogger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './config.js';
import { SecurPostError } from './errors.js';

export const OAUTH_CLIENT_ID = '';
export const OAUTH_SCOPES = ['openid', 'mailbox:read', 'events:read', 'offline_access'];

const TIMEOUT_MS = 10_000;
// Renew a little before the expiry, so a token never dies during a request.
const EXPIRY_MARGIN_MS = 60_000;
const SIGN_IN_TIMEOUT_MS = 15 * 60_000;

const logger = createLogger({ name: 'session' });

/**
 * The tokens live in the Gladys configuration, under keys outside the
 * `config_schema`: internal storage, never shown in the UI.
 */
export function createSession(gladys, { fetchImpl = fetch, clientId = OAUTH_CLIENT_ID } = {}) {
  let pendingSignIn = null;
  let refreshing = null;
  let unsaved = null;

  async function save(tokens) {
    // In memory first: SecurPost may rotate the refresh token, the previous one
    // is then dead whether Gladys stored the new one or not.
    Object.assign(gladys.config, tokens);
    unsaved = tokens;
    try {
      await gladys.setConfig(tokens);
      unsaved = null;
    } catch (err) {
      logger.error('Could not store the SecurPost tokens, will try again', err.message);
    }
  }

  async function requestTokens(params) {
    const { api_url: apiUrl } = normalizeConfig(gladys.config);
    let response;
    try {
      response = await fetchImpl(`${apiUrl}/auth/api/oauth2/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: new URLSearchParams({ client_id: clientId, ...params }).toString(),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      throw new SecurPostError('unavailable', err.name);
    }
    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw new SecurPostError('auth', `token endpoint, HTTP ${response.status}`);
    }
    if (!response.ok) {
      throw new SecurPostError('unavailable', `token endpoint, HTTP ${response.status}`);
    }
    const body = await response.json().catch(() => null);
    if (typeof body?.access_token !== 'string' || body.access_token === '') {
      throw new SecurPostError('unavailable', 'unexpected token response');
    }
    const lifetime = Number(body.expires_in);
    return {
      oauth_access_token: body.access_token,
      // A server that does not rotate answers no new refresh token.
      oauth_refresh_token: body.refresh_token ?? params.refresh_token ?? '',
      // 0: unknown, renewed when the API refuses the token.
      oauth_expires_at: Number.isFinite(lifetime) ? Date.now() + lifetime * 1000 : 0,
    };
  }

  // Single flight: two parallel refreshes would burn the same refresh token.
  function refresh() {
    refreshing ??= requestTokens({
      grant_type: 'refresh_token',
      refresh_token: gladys.config.oauth_refresh_token,
    })
      .then(save)
      .finally(() => {
        refreshing = null;
      });
    return refreshing;
  }

  const isSignedIn = () => Boolean(gladys.config.oauth_access_token);

  return {
    isConfigured: () => isSignedIn() || normalizeConfig(gladys.config).api_token !== '',

    /** The token to send. The account sign-in wins over a pasted token. */
    async getToken() {
      if (!isSignedIn()) {
        const { api_token: token } = normalizeConfig(gladys.config);
        if (token === '') {
          throw new SecurPostError('not_configured');
        }
        return token;
      }
      if (unsaved) {
        await save(unsaved);
      }
      const expiresAt = Number(gladys.config.oauth_expires_at) || 0;
      if (
        gladys.config.oauth_refresh_token &&
        expiresAt > 0 &&
        Date.now() > expiresAt - EXPIRY_MARGIN_MS
      ) {
        await refresh();
      }
      return gladys.config.oauth_access_token;
    },

    /**
     * The API refused `token`: get another one, or null when there is none.
     * @param {string} token
     */
    async renewToken(token) {
      if (!isSignedIn() || !gladys.config.oauth_refresh_token) {
        return null;
      }
      // Another request may have renewed it in the meantime.
      if (gladys.config.oauth_access_token === token) {
        await refresh();
      }
      return gladys.config.oauth_access_token;
    },

    /** "Connect" button: URL of the SecurPost sign-in page. */
    authorizeUrl(redirectUri) {
      if (!clientId) {
        throw new SecurPostError('oauth_unavailable');
      }
      const verifier = randomBytes(32).toString('base64url');
      const state = randomBytes(16).toString('base64url');
      pendingSignIn = { verifier, state, startedAt: Date.now() };
      const { api_url: apiUrl } = normalizeConfig(gladys.config);
      const url = new URL(`${apiUrl}/auth/api/oauth2/authorize`);
      url.search = new URLSearchParams({
        response_type: 'code',
        client_id: clientId,
        redirect_uri: redirectUri,
        scope: OAUTH_SCOPES.join(' '),
        state,
        code_challenge: createHash('sha256').update(verifier).digest('base64url'),
        code_challenge_method: 'S256',
      }).toString();
      return url.toString();
    },

    /** SecurPost redirected back: exchange the code for the tokens. */
    async completeSignIn({ code, state, redirectUri }) {
      const signIn = pendingSignIn;
      if (
        !signIn ||
        !code ||
        state !== signIn.state ||
        Date.now() - signIn.startedAt > SIGN_IN_TIMEOUT_MS
      ) {
        throw new SecurPostError('oauth_state');
      }
      pendingSignIn = null;
      await save(
        await requestTokens({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri,
          code_verifier: signIn.verifier,
        }),
      );
    },
  };
}
