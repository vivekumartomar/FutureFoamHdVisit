import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Grid } from '../src/components/Grid';
import { MultiSelect } from '../src/components/MultiSelect';
function Fixture() {
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <Grid
      rows={[
        { id: 'a', name: 'Zulu', price: 2 },
        { id: 'b', name: 'Alpha', price: 1 },
      ]}
      selectedId={selected}
      onSelect={setSelected}
      columns={[
        { key: 'name', label: 'Name', value: (r) => r.name },
        {
          key: 'price',
          label: 'Life Proof',
          group: 'Install Products',
          value: (r) => r.price,
          numeric: true,
        },
      ]}
    />
  );
}
describe('FRS common grid and picker behavior', () => {
  it('selects one row, sorts, and hides the full grouped column', async () => {
    const user = userEvent.setup();
    render(<Fixture />);
    await user.click(screen.getByText('Zulu'));
    expect(screen.getByText('Zulu').closest('tr')).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByText('Alpha'));
    expect(screen.getByText('Zulu').closest('tr')).toHaveAttribute('aria-selected', 'false');
    await user.click(screen.getByRole('button', { name: 'Column controls: Name' }));
    await user.click(screen.getByRole('menuitem', { name: /Sort Ascending/ }));
    expect(screen.getAllByRole('row')[2]).toHaveTextContent('Alpha');
    await user.click(screen.getByRole('button', { name: 'Column controls: Install Products' }));
    await user.hover(screen.getByRole('menuitem', { name: 'Columns' }));
    await user.click(screen.getByRole('checkbox', { name: 'Install Products' }));
    expect(screen.queryByRole('columnheader', { name: /Life Proof/ })).not.toBeInTheDocument();
  });
  it('retains multiple selections across picker pages and refresh restores page one', async () => {
    function Picker() {
      const [value, setValue] = useState<string[]>([]);
      return (
        <MultiSelect
          label="Users"
          placeholder="Select Users"
          choices={Array.from({ length: 12 }, (_, i) => ({ id: String(i), label: `Rep ${i}` }))}
          value={value}
          onChange={setValue}
          paged
        />
      );
    }
    const user = userEvent.setup();
    render(<Picker />);
    await user.click(screen.getByRole('button', { name: 'Select Users' }));
    await user.click(screen.getByRole('option', { name: 'Rep 0' }));
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await user.click(screen.getByRole('option', { name: 'Rep 10' }));
    expect(screen.getByRole('button', { name: 'Remove Rep 0' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Remove Rep 10' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(screen.getByText('Page 1 of 2')).toBeVisible();
  });
});
