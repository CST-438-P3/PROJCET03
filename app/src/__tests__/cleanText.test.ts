import { cleanText } from '../cleanText';

test('turns HTML entities back into characters', () => {
  expect(cleanText('I&#39;m Jax &amp; I don&#39;t run')).toBe("I'm Jax & I don't run");
});

test('drops the &nbsp; lines between paragraphs', () => {
  expect(cleanText('First part.\n&nbsp;\nSecond part.&nbsp;')).toBe('First part.\n\nSecond part.');
});

test('leaves plain text alone', () => {
  expect(cleanText('Calm and loves laps.')).toBe('Calm and loves laps.');
});

test('turns curly quotes and dashes back into characters', () => {
  expect(cleanText('Tara&rsquo;s day one&mdash;slow')).toBe('Tara\u2019s day one\u2014slow');
});
