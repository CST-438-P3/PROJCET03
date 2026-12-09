import { fireEvent, render, screen } from '@testing-library/react-native';
import App from '../../App';
import { api } from '../api';
import { tokenStore } from '../tokenStore';

// eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock factories can't use import
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('../useSignIn', () => ({ useSignIn: () => async () => true }));
jest.mock('../tokenStore', () => {
  let t: string | null = null;
  return {
    tokenStore: {
      get: jest.fn(async () => t),
      set: jest.fn(async (v: string) => { t = v; }),
      clear: jest.fn(async () => { t = null; }),
    },
  };
});

const respond = (status: number) =>
  (globalThis.fetch = jest.fn().mockResolvedValue({ ok: status < 400, status, json: async () => ({ status }) }) as jest.Mock);

const nearby = () => screen.findByRole('heading', { name: 'Pets near you' });
const login = () => screen.findByRole('button', { name: 'Sign in with GitHub' });

beforeEach(async () => { await tokenStore.clear(); });

test('a saved, still-valid token opens Nearby straight away', async () => {
  await tokenStore.set('jwt');
  respond(200);
  await render(<App />);
  expect(await nearby()).toBeTruthy();
  expect(globalThis.fetch).toHaveBeenCalledWith(expect.stringContaining('/users/me'), expect.anything());
});

test('signing in opens Nearby, and Sign out removes the token and shows the login page', async () => {
  await render(<App />);
  await fireEvent.press(await login());
  await fireEvent.press(await screen.findByRole('button', { name: 'Sign out' }));

  expect(await login()).toBeTruthy();
  expect(tokenStore.clear).toHaveBeenCalled();
});

test('any 401 sends you back to the login page', async () => {
  await render(<App />);
  await fireEvent.press(await login());
  await nearby();

  respond(401);
  await expect(api('/favorites')).rejects.toBeTruthy();

  expect(await login()).toBeTruthy();
});

test('Delete account asks first, then deletes, clears the token and shows the login page', async () => {
  respond(200);
  await render(<App />);
  await fireEvent.press(await login());
  await fireEvent.press(await screen.findByRole('button', { name: 'Delete account' }));
  respond(204);
  expect(globalThis.fetch).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByRole('button', { name: 'Yes, delete my account' }));

  expect(await login()).toBeTruthy();
  expect(globalThis.fetch).toHaveBeenCalledWith(expect.stringContaining('/users/me'), expect.objectContaining({ method: 'DELETE' }));
  expect(tokenStore.clear).toHaveBeenCalled();
});
