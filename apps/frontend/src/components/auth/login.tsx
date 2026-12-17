'use client';

import { OauthProvider } from '@gitroom/frontend/components/auth/providers/oauth.provider';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

export function Login() {
  const t = useT();
  const { oauthDisplayName } = useVariables();

  return (
    <div className="flex flex-col flex-1 gap-[24px]">
      <div>
        <h1 className="text-[40px] font-[500] -tracking-[0.8px] text-start">
          {t('sign_in', 'Sign In')}
        </h1>
        <p className="text-[14px] text-white/70 mt-[8px]">
          {t(
            'keycloak_sso_subtitle',
            `Authenticate with your ${oauthDisplayName || 'Keycloak'} account.`
          )}
        </p>
      </div>
      <div className="flex flex-col">
        <OauthProvider />
      </div>
    </div>
  );
}
