import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DisclaimerBanner } from '../components/DisclaimerBanner';

describe('DisclaimerBanner', () => {
  it('displays the exact concise medical disclaimer without technical or assessment wording', () => {
    render(<DisclaimerBanner />);

    const note = screen.getByRole('note', { name: 'Medical disclaimer' });
    expect(note).toHaveTextContent(
      'Disclaimer: Sweety is designed for blood glucose tracking only. It does not provide medical diagnosis or treatment advice.'
    );
    expect(note).not.toHaveTextContent(/portfolio/i);
    expect(note).not.toHaveTextContent(/assessment/i);
    expect(note).not.toHaveTextContent(/40|600|validation/i);
  });
});
