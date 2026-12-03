import { fireEvent, render, screen } from '@testing-library/react-native';
import App from '../../App';
import { tokenStore } from '../tokenStore';

// eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock factories can't use import
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('../useSignIn', () => ({ useSignIn: () => async () => true, useDevSignIn: () => async () => true }));
jest.mock('../tokenStore', () => {
  let t: string | null = null;
  return { tokenStore: { get: jest.fn(async () => t), set: jest.fn(async (v: string) => { t = v; }), clear: jest.fn(async () => { t = null; }) } };
});

const monterey = { id: 1, name: 'Monterey Shelter', address: '1 Ocean Ave', zip: '93940', phone: '831-555-0100' };
const salinas = { id: 2, name: 'Salinas Animal Services', address: '144 Hitchcock Rd', zip: '93901', email: 'hi@salinas.org' };
const rex = { id: 20, shelter: { id: 2, name: 'Salinas Animal Services' }, name: 'Rex', species: 'DOG', status: 'ADOPTED' };

// The API as the app sees it: staff of two shelters, Salinas has one adopted dog, and opening Rex works.
function answer(url: string) {
  if (url.endsWith('/shelters/mine')) return [monterey, salinas];
  if (url.includes('/posts?')) {
    const content = url.includes('shelterId=2') && url.includes('status=ADOPTED') ? [rex] : [];
    return { page: 0, size: 50, totalElements: content.length, totalPages: 1, content };
  }
  if (url.endsWith('/posts/20')) return rex;
  return {};
}

beforeEach(async () => {
  await tokenStore.clear();
  globalThis.fetch = jest.fn(async (url: string) => ({ ok: true, status: 200, json: async () => answer(url) })) as unknown as typeof fetch;
});

test('going back from a post keeps the shelter and tab you picked', async () => {
  await render(<App />);
  await fireEvent.press(await screen.findByRole('button', { name: 'Sign in with GitHub' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'My shelter' }));
  await fireEvent.press(await screen.findByRole('tab', { name: 'Salinas Animal Services' }));
  await fireEvent.press(screen.getByRole('tab', { name: 'Adopted' }));

  await fireEvent.press(await screen.findByRole('button', { name: 'Open Rex' }));
  await fireEvent.press(await screen.findByRole('button', { name: /back/i }));

  expect(screen.getByRole('tab', { name: 'Salinas Animal Services' })).toBeSelected();
  expect(screen.getByRole('tab', { name: 'Adopted' })).toBeSelected();
  expect(screen.getByText('Rex')).toBeTruthy();
});
