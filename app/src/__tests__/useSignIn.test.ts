import { renderHook } from '@testing-library/react-native';
import { useAuthRequest } from 'expo-auth-session';
import { api, ApiError } from '../api';
import { tokenStore } from '../tokenStore';
import { useSignIn } from '../useSignIn';

jest.mock('expo-web-browser', () => ({ maybeCompleteAuthSession: jest.fn() }));
jest.mock('expo-auth-session', () => ({ makeRedirectUri: () => 'http://localhost:8081', useAuthRequest: jest.fn() }));
jest.mock('../api', () => ({ ...jest.requireActual('../api'), api: jest.fn() }));
jest.mock('../tokenStore', () => ({ tokenStore: { set: jest.fn(async () => {}) } }));

const prompt = jest.fn();
beforeEach(() => {
  jest.clearAllMocks();
  (useAuthRequest as jest.Mock).mockImplementation(() => [
    { codeVerifier: 'verifier', redirectUri: 'http://localhost:8081' },
    null,
    prompt,
  ]);
});

const signIn = async () => (await renderHook(() => useSignIn())).result.current;

test('sends the code and PKCE verifier to the API and stores the JWT', async () => {
  prompt.mockResolvedValue({ type: 'success', params: { code: 'abc' } });
  (api as jest.Mock).mockResolvedValue({ token: 'jwt', user: { id: 1 } });

  await expect((await signIn())('github')).resolves.toBe(true);

  expect(api).toHaveBeenCalledWith('/auth/github', {
    method: 'POST',
    body: JSON.stringify({ code: 'abc', codeVerifier: 'verifier', redirectUri: 'http://localhost:8081' }),
  });
  expect(tokenStore.set).toHaveBeenCalledWith('jwt');
});

test('closing the consent page is not an error and calls nothing', async () => {
  prompt.mockResolvedValue({ type: 'cancel' });
  await expect((await signIn())('google')).resolves.toBe(false);
  expect(api).not.toHaveBeenCalled();
});

test("passes the API's error through so the login page shows its message", async () => {
  prompt.mockResolvedValue({ type: 'success', params: { code: 'abc' } });
  const error = new ApiError({ status: 409, detail: 'This email is registered with GitHub' });
  (api as jest.Mock).mockRejectedValue(error);

  await expect((await signIn())('google')).rejects.toBe(error);
  expect(tokenStore.set).not.toHaveBeenCalled();
});

test('a provider error is thrown', async () => {
  prompt.mockResolvedValue({ type: 'error', params: { error: 'access_denied' } });
  await expect((await signIn())('github')).rejects.toThrow('access_denied');
});
