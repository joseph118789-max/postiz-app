'use client';

import { useCallback, useState } from 'react';
import SafeImage from '@gitroom/react/helpers/safe.image';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

export const OauthProvider = () => {
  const fetch = useFetch();
  const { oauthLogoUrl, oauthDisplayName } = useVariables();
  const t = useT();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const gotoLogin = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const response = await fetch('/auth/oauth/GENERIC');
      if (!response.ok) {
        const msg = await response.text().catch(() => '');
        throw new Error(
          msg || `Login link request failed with status ${response.status}`
        );
      }
      const link = await response.text();
      window.location.href = link;
    } catch (err: any) {
      setError(err?.message || 'Failed to initiate Keycloak login');
      setLoading(false);
    }
  }, [fetch]);

  return (
    <div className="flex flex-col gap-[10px] w-full">
      <button
        type="button"
        onClick={gotoLogin}
        disabled={loading}
        className="cursor-pointer flex-1 bg-white hover:bg-white/90 disabled:opacity-60 h-[48px] px-[16px] rounded-[8px] flex justify-center items-center text-customColor16 font-[600] gap-[10px] transition-opacity"
      >
        {oauthLogoUrl ? (
          <SafeImage
            src={oauthLogoUrl}
            alt="Keycloak"
            width={24}
            height={24}
          />
        ) : (
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            <circle cx="12" cy="11" r="2" />
            <path d="M12 13v3" />
          </svg>
        )}
        <span>
          {loading
            ? t('redirecting', 'Redirecting...')
            : `${t('sign_in_with', 'Sign in with')} ${
                oauthDisplayName || 'Keycloak'
              }`}
        </span>
      </button>
      {error && (
        <div className="text-red-400 text-[13px] bg-red-500/10 border border-red-500/30 rounded-[8px] p-[10px]">
          {error}
        </div>
      )}
    </div>
  );
};
