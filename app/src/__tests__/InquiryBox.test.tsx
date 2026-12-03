import { fireEvent, render, screen } from '@testing-library/react-native';
import { ApiError } from '../api';
import { InquiryBox } from '../InquiryBox';

// What the API sends back after a successful send
const sentInquiry = { id: 1, postId: 7, message: 'Is she good with cats?', createdAt: '2026-12-02T10:00:00Z' };

test('sending a message calls the API and shows a thank-you', async () => {
  const send = jest.fn().mockResolvedValue(sentInquiry);
  await render(<InquiryBox postId={7} petName="Mochi" send={send} />);

  await fireEvent.changeText(screen.getByLabelText('Message about Mochi'), 'Is she good with cats?');
  await fireEvent.press(screen.getByRole('button', { name: 'Send message' }));

  expect(send).toHaveBeenCalledWith(7, 'Is she good with cats?');
  expect(await screen.findByText('Message sent')).toBeTruthy();
  expect(screen.getByText('The shelter will answer you by email.')).toBeTruthy();
});

test('ask something else goes back to an empty box', async () => {
  const send = jest.fn().mockResolvedValue(sentInquiry);
  await render(<InquiryBox postId={7} petName="Mochi" send={send} />);
  await fireEvent.changeText(screen.getByLabelText('Message about Mochi'), 'Hi!');
  await fireEvent.press(screen.getByRole('button', { name: 'Send message' }));

  await fireEvent.press(await screen.findByRole('button', { name: 'Ask something else' }));

  expect(screen.getByLabelText('Message about Mochi').props.value).toBe('');
});

test('an empty message shows an error without calling the API', async () => {
  const send = jest.fn();
  await render(<InquiryBox postId={7} petName="Mochi" send={send} />);

  await fireEvent.changeText(screen.getByLabelText('Message about Mochi'), '   ');
  await fireEvent.press(screen.getByRole('button', { name: 'Send message' }));

  expect(screen.getByRole('alert')).toHaveTextContent("Message can't be empty");
  expect(send).not.toHaveBeenCalled();
});

test('the API error message is shown as it is, and the text is kept', async () => {
  const send = jest.fn().mockRejectedValue(
    new ApiError({ status: 404, title: 'Not Found', detail: 'This post is no longer available' }),
  );
  await render(<InquiryBox postId={7} petName="Mochi" send={send} />);

  await fireEvent.changeText(screen.getByLabelText('Message about Mochi'), 'Still available?');
  await fireEvent.press(screen.getByRole('button', { name: 'Send message' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('This post is no longer available');
  // The user doesn't have to type their message again
  expect(screen.getByLabelText('Message about Mochi').props.value).toBe('Still available?');
});

test('a network error shows a general message', async () => {
  const send = jest.fn().mockRejectedValue(new Error('network'));
  await render(<InquiryBox postId={7} petName="Mochi" send={send} />);

  await fireEvent.changeText(screen.getByLabelText('Message about Mochi'), 'Hi!');
  await fireEvent.press(screen.getByRole('button', { name: 'Send message' }));

  expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't send your message. Please try again.");
});

test('the send button is disabled while sending', async () => {
  // A send that doesn't finish until we call finishSending()
  let finishSending = () => {};
  const slowSend = jest.fn(() => new Promise<typeof sentInquiry>((resolve) => {
    finishSending = () => resolve(sentInquiry);
  }));
  await render(<InquiryBox postId={7} petName="Mochi" send={slowSend} />);

  await fireEvent.changeText(screen.getByLabelText('Message about Mochi'), 'Hi!');
  await fireEvent.press(screen.getByRole('button', { name: 'Send message' }));
  expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled();

  finishSending();
  expect(await screen.findByText('Message sent')).toBeTruthy();
});