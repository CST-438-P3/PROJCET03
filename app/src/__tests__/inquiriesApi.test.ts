import { api } from '../api';
import { getMyInquiries, sendInquiry } from '../inquiriesApi';

// Swap the real api() for a fake one, so these tests never hit a real server
jest.mock('../api', () => ({ api: jest.fn() }));
const fakeApi = api as jest.Mock;

beforeEach(() => {
  fakeApi.mockReset();
});

test('sendInquiry POSTs the message for that post', async () => {
  const sent = { id: 1, postId: 7, message: 'Hi!', createdAt: '2026-12-02T10:00:00Z' };
  fakeApi.mockResolvedValue(sent);

  const result = await sendInquiry(7, 'Hi!');

  expect(fakeApi).toHaveBeenCalledWith('/posts/7/inquiries', {
    method: 'POST',
    body: JSON.stringify({ message: 'Hi!' }),
  });
  expect(result).toEqual(sent);
});

test('getMyInquiries asks for the first page by default', async () => {
  const page = { page: 0, size: 20, totalElements: 0, totalPages: 0, content: [] };
  fakeApi.mockResolvedValue(page);

  const result = await getMyInquiries();

  expect(fakeApi).toHaveBeenCalledWith('/inquiries?page=0&size=20');
  expect(result).toEqual(page);
});

test('getMyInquiries can ask for a later page', async () => {
  fakeApi.mockResolvedValue({ page: 2, size: 5, totalElements: 11, totalPages: 3, content: [] });

  await getMyInquiries(2, 5);

  expect(fakeApi).toHaveBeenCalledWith('/inquiries?page=2&size=5');
});