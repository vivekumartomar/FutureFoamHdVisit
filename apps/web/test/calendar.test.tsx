import { render, screen } from '@testing-library/react';
import { useState } from 'react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DateField } from '../src/components/DateField';
function Fixture() {
  const [date, setDate] = useState('2026-11-27');
  return <DateField value={date} onChange={setDate} today="2026-11-27" />;
}
describe('FRS visit calendar', () => {
  it('allows today and earlier dates, disables tomorrow and next-month navigation, and writes the selected date', async () => {
    const user = userEvent.setup();
    render(<Fixture />);
    await user.click(screen.getByRole('button', { name: 'Open calendar' }));
    expect(screen.getByRole('button', { name: '2026-11-27' })).toBeEnabled();
    expect(screen.getByRole('button', { name: '2026-11-28' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: '2026-11-26' }));
    expect(screen.getByLabelText('Visit Date')).toHaveValue('2026-11-26');
  });
});
