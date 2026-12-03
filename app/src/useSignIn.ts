import { makeRedirectUri, useAuthRequest } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { api, setDevBypass } from './api';
import type { Provider } from './LoginScreen';
import { tokenStore } from './tokenStore';

// On web the provider redirects the popup back to this app; this closes it and hands the code to the opener.
WebBrowser.maybeCompleteAuthSession();

const GITHUB = { authorizationEndpoint: 'https://github.com/login/oauth/authorize' };
const GOOGLE = { authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth' };

/**
 * Returns `signIn(provider)`: opens the provider's consent page (PKCE), sends the code to the API,
 * and stores the API JWT. Resolves `true` when signed in, `false` if the user closed the page,
 * and throws (an `ApiError` with the PRD's message) when sign-in fails.
 */
export function useSignIn(): (provider: Provider) => Promise<boolean> {
  const redirectUri = makeRedirectUri();
  const [github, , promptGithub] = useAuthRequest(
    { clientId: process.env.EXPO_PUBLIC_GITHUB_CLIENT_ID ?? '', scopes: ['read:user', 'user:email'], redirectUri },
    GITHUB,
  );
  const [google, , promptGoogle] = useAuthRequest(
    { clientId: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ?? '', scopes: ['openid', 'email', 'profile'], redirectUri },
    GOOGLE,
  );

  return async (provider) => {
    const [request, prompt] = provider === 'github' ? [github, promptGithub] : [google, promptGoogle];
    if (!request) throw new Error('Sign-in is still loading');
    const result = await prompt();
    if (result.type === 'error') throw new Error(result.params.error ?? 'Sign-in failed');
    if (result.type !== 'success') return false;

    const { token } = await api<{ token: string }>(`/auth/${provider}`, {
      method: 'POST',
      body: JSON.stringify({ code: result.params.code, codeVerifier: request.codeVerifier, redirectUri: request.redirectUri }),
    });
    await tokenStore.set(token);
    return true;
  };
}

/** Development-only client shortcut. It never contacts an OAuth provider or API. */
export function useDevSignIn(): () => Promise<boolean> {
  return async () => {
    // This button is intentionally a UI-only bypass for local development.
    // It must not be used as authentication in a deployed build.
    setDevBypass(true);
    await tokenStore.clear();
    return true;
  };
}
