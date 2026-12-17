'use client';

import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';
import { OauthProvider } from '@gitroom/frontend/components/auth/providers/oauth.provider';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

export function Register() {
  const getQuery = useSearchParams();
  const fetch = useFetch();
  const t = useT();
  const { oauthDisplayName } = useVariables();
  const code = getQuery?.get('code') || '';
  const state = getQuery?.get('state') || '';
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      if (code) {
        try {
          const res = await fetch('/auth/oauth/GENERIC/exists', {
            method: 'POST',
            body: JSON.stringify({ code, state }),
          });
          if (!res.ok && !cancelled) {
            const msg = await res.text().catch(() => '');
            setError(msg || `Keycloak authentication failed (${res.status})`);
          }
        } catch (err: any) {
          if (!cancelled) {
            setError(err?.message || 'Keycloak authentication failed');
          }
        }
        return;
      }

      try {
        const res = await fetch('/auth/oauth/GENERIC');
        if (!res.ok) {
          const msg = await res.text().catch(() => '');
          throw new Error(msg || `Failed to load Keycloak login (${res.status})`);
        }
        const link = await res.text();
        if (!cancelled && link) {
          window.location.href = link;
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err?.message || 'Failed to redirect to Keycloak');
        }
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [code, state]);

  return (
    <div className="flex flex-col flex-1 gap-[24px]">
      <div>
        <h1 className="text-[40px] font-[500] -tracking-[0.8px] text-start">
          {t('sign_in', 'Sign In')}
        </h1>
        <p className="text-[14px] text-white/70 mt-[8px]">
          {code
            ? t(
                'completing_keycloak_login',
                `Completing ${oauthDisplayName || 'Keycloak'} sign-in...`
              )
            : t(
                'redirecting_to_keycloak',
                `Redirecting to ${oauthDisplayName || 'Keycloak'}...`
              )}
        </p>
      </div>
      {!error ? (
        <div className="flex flex-col gap-[16px]">
          <LoadingComponent />
          <OauthProvider />
        </div>
      ) : (
        <div className="flex flex-col gap-[16px]">
          <div className="text-red-400 text-[13px] bg-red-500/10 border border-red-500/30 rounded-[8px] p-[12px]">
            {error}
          </div>
          <OauthProvider />
        </div>
      )}
    </div>
  );
}
