import {
  AuthProvider,
  AuthProviderAbstract,
} from '@gitroom/backend/services/auth/providers.interface';

@AuthProvider({ provider: 'GENERIC' })
export class OauthProvider extends AuthProviderAbstract {
  private getConfig() {
    const {
      KEYCLOAK_URL,
      KEYCLOAK_PUBLIC_URL,
      KEYCLOAK_REALM,
      KEYCLOAK_CLIENT_ID,
      KEYCLOAK_CLIENT_SECRET,
      POSTIZ_OAUTH_AUTH_URL,
      POSTIZ_OAUTH_CLIENT_ID,
      POSTIZ_OAUTH_CLIENT_SECRET,
      POSTIZ_OAUTH_TOKEN_URL,
      POSTIZ_OAUTH_USERINFO_URL,
      FRONTEND_URL,
    } = process.env;

    const kcInternalBase = KEYCLOAK_URL?.replace(/\/+$/, '');
    const kcPublicBase = (KEYCLOAK_PUBLIC_URL || KEYCLOAK_URL)?.replace(/\/+$/, '');
    const kcRealm = KEYCLOAK_REALM?.trim();

    const authUrl =
      POSTIZ_OAUTH_AUTH_URL ||
      (kcPublicBase && kcRealm
        ? `${kcPublicBase}/realms/${kcRealm}/protocol/openid-connect/auth`
        : '');
    const tokenUrl =
      POSTIZ_OAUTH_TOKEN_URL ||
      (kcInternalBase && kcRealm
        ? `${kcInternalBase}/realms/${kcRealm}/protocol/openid-connect/token`
        : '');
    const userInfoUrl =
      POSTIZ_OAUTH_USERINFO_URL ||
      (kcInternalBase && kcRealm
        ? `${kcInternalBase}/realms/${kcRealm}/protocol/openid-connect/userinfo`
        : '');
    const logoutUrl =
      kcPublicBase && kcRealm
        ? `${kcPublicBase}/realms/${kcRealm}/protocol/openid-connect/logout`
        : '';

    const clientId = KEYCLOAK_CLIENT_ID || POSTIZ_OAUTH_CLIENT_ID;
    const clientSecret = KEYCLOAK_CLIENT_SECRET || POSTIZ_OAUTH_CLIENT_SECRET;

    if (!userInfoUrl || !tokenUrl || !clientId || !authUrl || !FRONTEND_URL) {
      throw new Error(
        'Keycloak OIDC environment variables are not set (KEYCLOAK_URL, KEYCLOAK_REALM, KEYCLOAK_CLIENT_ID, FRONTEND_URL)'
      );
    }

    return {
      authUrl,
      tokenUrl,
      userInfoUrl,
      logoutUrl,
      clientId,
      clientSecret: clientSecret || '',
      frontendUrl: FRONTEND_URL.replace(/\/+$/, ''),
    };
  }

  generateLink(query?: { state?: string }): string {
    const { authUrl, clientId, frontendUrl } = this.getConfig();
    const params = new URLSearchParams({
      client_id: clientId,
      scope: 'openid profile email',
      response_type: 'code',
      state: query?.state || 'login',
      redirect_uri: `${frontendUrl}/settings`,
    });

    return `${authUrl}?${params.toString()}`;
  }

  getLogoutUrl(postLogoutRedirectUri?: string): string | null {
    try {
      const { logoutUrl, clientId, frontendUrl } = this.getConfig();
      if (!logoutUrl) {
        return null;
      }
      const params = new URLSearchParams({
        client_id: clientId,
        post_logout_redirect_uri:
          postLogoutRedirectUri || `${frontendUrl}/auth/login`,
      });
      return `${logoutUrl}?${params.toString()}`;
    } catch {
      return null;
    }
  }

  async getToken(code: string, _redirectUri?: string): Promise<string> {
    const { tokenUrl, clientId, clientSecret, frontendUrl } = this.getConfig();
    const bodyParams: Record<string, string> = {
      grant_type: 'authorization_code',
      client_id: clientId,
      code,
      redirect_uri: `${frontendUrl}/settings`,
    };
    if (clientSecret) {
      bodyParams.client_secret = clientSecret;
    }

    const response = await fetch(`${tokenUrl}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: new URLSearchParams(bodyParams),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Token request failed: ${error}`);
    }

    const { access_token } = await response.json();
    return access_token;
  }

  async getUser(access_token: string): Promise<{ email: string; id: string }> {
    const { userInfoUrl } = this.getConfig();
    const response = await fetch(`${userInfoUrl}`, {
      headers: {
        Authorization: `Bearer ${access_token}`,
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`User info request failed: ${error}`);
    }

    const info = await response.json();
    const id = info.sub;
    const email = (
      info.email ||
      (info.preferred_username
        ? `${info.preferred_username}@keycloak.local`
        : `${id}@keycloak.local`)
    ).toLowerCase();
    return { email, id };
  }
}
