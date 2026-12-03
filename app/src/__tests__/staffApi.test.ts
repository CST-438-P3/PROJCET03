import { api } from '../api';
import { changePostStatus, createPost, listMyShelters, listShelterPosts } from '../staffApi';

// Swap the real api() for a fake one, so these tests never hit a real server
jest.mock('../api', () => ({ api: jest.fn() }));
const fakeApi = api as jest.Mock;

const mochi = { id: 1, shelter: { id: 7, name: 'Monterey Shelter' }, name: 'Mochi', species: 'CAT', status: 'AVAILABLE' };

beforeEach(() => {
  fakeApi.mockReset();
});

test('listMyShelters asks for the signed-in user\'s shelters', async () => {
  fakeApi.mockResolvedValue([{ id: 7, name: 'Monterey Shelter' }]);

  expect(await listMyShelters()).toEqual([{ id: 7, name: 'Monterey Shelter' }]);
  expect(fakeApi).toHaveBeenCalledWith('/shelters/mine');
});

test('listShelterPosts gets every page for one shelter and status', async () => {
  const first = Array.from({ length: 50 }, (_, i) => ({ ...mochi, id: i + 1 }));
  fakeApi
    .mockResolvedValueOnce({ page: 0, size: 50, totalElements: 51, totalPages: 2, content: first })
    .mockResolvedValueOnce({ page: 1, size: 50, totalElements: 51, totalPages: 2, content: [{ ...mochi, id: 51 }] });

  const posts = await listShelterPosts(7, 'ADOPTED');

  expect(posts).toHaveLength(51);
  expect(fakeApi).toHaveBeenNthCalledWith(1, '/posts?shelterId=7&status=ADOPTED&page=0&size=50');
  expect(fakeApi).toHaveBeenNthCalledWith(2, '/posts?shelterId=7&status=ADOPTED&page=1&size=50');
});

test('listShelterPosts stops on an empty page even if totalPages says there are more', async () => {
  fakeApi
    .mockResolvedValueOnce({ page: 0, size: 50, totalElements: 9, totalPages: 9, content: [mochi] })
    .mockResolvedValue({ page: 1, size: 50, totalElements: 9, totalPages: 9, content: [] });

  expect(await listShelterPosts(7, 'AVAILABLE')).toEqual([mochi]);
  expect(fakeApi).toHaveBeenCalledTimes(2);
});

test('createPost and changePostStatus send the right method and body', async () => {
  fakeApi.mockResolvedValue(mochi);
  const input = { shelterId: 7, name: 'Mochi', species: 'CAT' as const };

  await createPost(input);
  expect(fakeApi).toHaveBeenCalledWith('/posts', { method: 'POST', body: JSON.stringify(input) });

  await changePostStatus(1, 'ADOPTED');
  expect(fakeApi).toHaveBeenCalledWith('/posts/1', { method: 'PATCH', body: JSON.stringify({ status: 'ADOPTED' }) });
});
