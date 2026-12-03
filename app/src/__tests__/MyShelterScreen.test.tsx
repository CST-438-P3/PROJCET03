import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { BackHandler } from 'react-native';
import { MyShelterScreen } from '../MyShelterScreen';
import { StaffApi } from '../staffApi';
import { Post, Shelter } from '../types';

const monterey: Shelter = { id: 1, name: 'Monterey Shelter', address: '1 Ocean Ave', zip: '93940', phone: '831-555-0100' };
const salinas: Shelter = { id: 2, name: 'Salinas Animal Services', address: '144 Hitchcock Rd', zip: '93901', email: 'hi@salinas.org' };
const mochi: Post = { id: 10, shelter: { id: 1, name: 'Monterey Shelter' }, name: 'Mochi', species: 'CAT', breed: 'Tabby', ageMonths: 24, status: 'AVAILABLE' };
const max: Post = { id: 11, shelter: { id: 1, name: 'Monterey Shelter' }, name: 'Max', species: 'DOG', status: 'ADOPTED' };

// A fake staff API. Each test changes only what it needs.
function fakeApi(changes: Partial<StaffApi> = {}): StaffApi {
  return {
    listMyShelters: jest.fn().mockResolvedValue([monterey]),
    listShelterPosts: jest.fn(async (_shelterId: number, status: string) => (status === 'AVAILABLE' ? [mochi] : [max])),
    createPost: jest.fn().mockResolvedValue(mochi),
    changePostStatus: jest.fn().mockResolvedValue({ ...mochi, status: 'ADOPTED' }),
    ...changes,
  };
}

test('shows the shelter and its available posts first', async () => {
  const api = fakeApi();
  await render(<MyShelterScreen onBack={() => {}} onOpenPost={() => {}} api={api} />);

  expect(await screen.findByText('Mochi')).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Monterey Shelter' })).toBeTruthy();
  expect(screen.getByText('Cat · Tabby · 2 years')).toBeTruthy();
  expect(api.listShelterPosts).toHaveBeenCalledWith(1, 'AVAILABLE');
});

test('the Adopted tab shows adopted posts without a Mark adopted button', async () => {
  await render(<MyShelterScreen onBack={() => {}} onOpenPost={() => {}} api={fakeApi()} />);
  await screen.findByText('Mochi');

  await fireEvent.press(screen.getByRole('tab', { name: 'Adopted' }));

  expect(await screen.findByText('Max')).toBeTruthy();
  expect(screen.queryByText('Mochi')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Mark Max adopted' })).toBeNull();
});

test('marking a pet adopted saves it and takes it off the available list', async () => {
  const api = fakeApi();
  await render(<MyShelterScreen onBack={() => {}} onOpenPost={() => {}} api={api} />);
  await screen.findByText('Mochi');

  await fireEvent.press(screen.getByRole('button', { name: 'Mark Mochi adopted' }));

  expect(api.changePostStatus).toHaveBeenCalledWith(10, 'ADOPTED');
  expect(await screen.findByText('No pets up for adoption. Add the first one.')).toBeTruthy();
});

test('tapping a post opens it', async () => {
  const onOpenPost = jest.fn();
  await render(<MyShelterScreen onBack={() => {}} onOpenPost={onOpenPost} api={fakeApi()} />);

  await fireEvent.press(await screen.findByRole('button', { name: 'Open Mochi' }));
  expect(onOpenPost).toHaveBeenCalledWith(mochi);
});

test('staff of two shelters can switch between them', async () => {
  const api = fakeApi({ listMyShelters: jest.fn().mockResolvedValue([monterey, salinas]) });
  await render(<MyShelterScreen onBack={() => {}} onOpenPost={() => {}} api={api} />);
  await screen.findByText('Mochi');

  await fireEvent.press(screen.getByRole('tab', { name: 'Salinas Animal Services' }));

  expect(await screen.findByRole('heading', { name: 'Salinas Animal Services' })).toBeTruthy();
  expect(api.listShelterPosts).toHaveBeenLastCalledWith(2, 'AVAILABLE');
});

test('a user who is not staff anywhere is told to ask an admin', async () => {
  await render(<MyShelterScreen onBack={() => {}} onOpenPost={() => {}}
    api={fakeApi({ listMyShelters: jest.fn().mockResolvedValue([]) })} />);

  expect(await screen.findByText("You aren't staff for any shelter yet. Ask an admin to add you.")).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'New post' })).toBeNull();
});

test('if loading fails, try again loads the posts', async () => {
  const listShelterPosts = jest.fn().mockRejectedValueOnce(new Error('network')).mockResolvedValue([mochi]);
  await render(<MyShelterScreen onBack={() => {}} onOpenPost={() => {}} api={fakeApi({ listShelterPosts })} />);

  expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load the posts. Please try again.");
  await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('Mochi')).toBeTruthy();
});

test('creating a post saves it and reloads the list', async () => {
  const api = fakeApi();
  await render(<MyShelterScreen onBack={() => {}} onOpenPost={() => {}} api={api} />);
  await screen.findByText('Mochi');

  await fireEvent.press(screen.getByRole('button', { name: 'New post' }));
  await fireEvent.changeText(screen.getByLabelText('Name'), 'Luna');
  await fireEvent.press(screen.getByRole('radio', { name: 'Cat' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Create post' }));

  expect(api.createPost).toHaveBeenCalledWith(expect.objectContaining({ shelterId: 1, name: 'Luna', species: 'CAT' }));
  expect(api.listShelterPosts).toHaveBeenCalledTimes(2);
});

test('the back arrow and Android back both go back', async () => {
  const addListener = jest.spyOn(BackHandler, 'addEventListener');
  const onBack = jest.fn();
  await render(<MyShelterScreen onBack={onBack} onOpenPost={() => {}} api={fakeApi()} />);
  await screen.findByText('Mochi');

  await fireEvent.press(screen.getByRole('button', { name: 'Back to search' }));
  // Presses Android back by calling the handler the screen gave to BackHandler
  await act(async () => {
    expect((addListener.mock.calls[addListener.mock.calls.length - 1][1] as () => boolean)()).toBe(true);
  });
  expect(onBack).toHaveBeenCalledTimes(2);
  addListener.mockRestore();
});

test('a slow answer for the tab you left does not replace the tab you are on', async () => {
  let answerAvailable: (posts: Post[]) => void = () => {};
  const listShelterPosts = jest.fn((_shelterId: number, status: string) =>
    status === 'AVAILABLE' ? new Promise<Post[]>((resolve) => { answerAvailable = resolve; }) : Promise.resolve([max]));
  await render(<MyShelterScreen onBack={() => {}} onOpenPost={() => {}} api={fakeApi({ listShelterPosts })} />);
  await screen.findByRole('tab', { name: 'Adopted' });

  await fireEvent.press(screen.getByRole('tab', { name: 'Adopted' }));
  expect(await screen.findByText('Max')).toBeTruthy();
  // The first request (Available) answers only now, after the user moved on.
  await act(async () => answerAvailable([mochi]));

  expect(screen.getByText('Max')).toBeTruthy();
  expect(screen.queryByText('Mochi')).toBeNull();
});
