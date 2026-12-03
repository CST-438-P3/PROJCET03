import { fireEvent, render, screen } from '@testing-library/react-native';
import { ApiError } from '../api';
import { PostFormSheet, postFieldErrors, toPostInput } from '../PostFormSheet';

const blank = { name: '', breed: '', age: '', description: '', photoUrl: '' };

test('postFieldErrors puts each API message under its own field', () => {
  expect(postFieldErrors('Name is required; Species is required; Age must be between 0 and 360 months; '
    + 'Photo URL must be an http or https link')).toEqual({
    name: 'Name is required',
    species: 'Species is required',
    age: 'Age must be between 0 and 360 months',
    photoUrl: 'Photo URL must be an http or https link',
  });
  expect(postFieldErrors('Breed must be 60 characters or less; Description must be 2000 characters or less'))
    .toEqual({ breed: 'Breed must be 60 characters or less', description: 'Description must be 2000 characters or less' });
  expect(postFieldErrors("You can't post for this shelter")).toEqual({ form: "You can't post for this shelter" });
});

test('toPostInput leaves blank optional boxes out and sends the age as a number', () => {
  expect(toPostInput(7, { ...blank, name: 'Mochi', age: ' 24 ', breed: '  ' }, 'CAT', 'FEMALE', null)).toEqual({
    shelterId: 7, name: 'Mochi', species: 'CAT', breed: undefined, sex: 'FEMALE', size: undefined,
    ageMonths: 24, description: undefined, photoUrl: undefined,
  });
  expect(toPostInput(7, blank, null, 'UNKNOWN', 'LARGE')).toMatchObject({ ageMonths: undefined, size: 'LARGE' });
});

test('filling the form and saving sends the post', async () => {
  const onSubmit = jest.fn().mockResolvedValue(undefined);
  await render(<PostFormSheet shelterId={7} onSubmit={onSubmit} onClose={() => {}} />);

  await fireEvent.changeText(screen.getByLabelText('Name'), 'Max');
  await fireEvent.press(screen.getByRole('radio', { name: 'Dog' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Male' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Medium' }));
  await fireEvent.changeText(screen.getByLabelText('Age in months (optional)'), '1a8');
  await fireEvent.changeText(screen.getByLabelText('Photo URL (optional)'), 'https://example.com/max.jpg');
  await fireEvent.press(screen.getByRole('button', { name: 'Create post' }));

  expect(onSubmit).toHaveBeenCalledWith({
    shelterId: 7, name: 'Max', species: 'DOG', breed: undefined, sex: 'MALE', size: 'MEDIUM',
    ageMonths: 18, description: undefined, photoUrl: 'https://example.com/max.jpg',
  });
  expect(screen.getByRole('radio', { name: 'Dog' })).toBeChecked();
});

test('a 400 from the API shows each message under its field', async () => {
  const onSubmit = jest.fn().mockRejectedValue(new ApiError({ status: 400, detail: 'Name is required; Species is required' }));
  await render(<PostFormSheet shelterId={7} onSubmit={onSubmit} onClose={() => {}} />);

  await fireEvent.press(screen.getByRole('button', { name: 'Create post' }));

  expect(await screen.findByText('Name is required')).toBeTruthy();
  expect(screen.getByText('Species is required')).toBeTruthy();
});

test('any other failure shows a general message', async () => {
  const onSubmit = jest.fn().mockRejectedValue(new Error('network'));
  await render(<PostFormSheet shelterId={7} onSubmit={onSubmit} onClose={() => {}} />);

  await fireEvent.press(screen.getByRole('button', { name: 'Create post' }));

  expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't save the post. Please try again.");
});

test('Close closes the form', async () => {
  const onClose = jest.fn();
  await render(<PostFormSheet shelterId={7} onSubmit={jest.fn()} onClose={onClose} />);

  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  expect(onClose).toHaveBeenCalled();
});
