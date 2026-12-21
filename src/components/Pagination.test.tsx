import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Pagination } from './Pagination';

afterEach(() => {
  cleanup();
});

describe('Pagination', () => {
  it('renders current page info and enables both buttons on middle pages', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<Pagination page={2} total={5} onChange={onChange} />);

    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();
    expect(screen.getByText('Page 2 of 5')).toBeInTheDocument();

    const prev = screen.getByRole('button', { name: 'Previous' });
    const next = screen.getByRole('button', { name: 'Next' });

    expect(prev).toBeEnabled();
    expect(next).toBeEnabled();

    await user.click(prev);
    expect(onChange).toHaveBeenCalledWith(1);

    await user.click(next);
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it('disables Previous on the first page', () => {
    render(<Pagination page={1} total={5} onChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
  });

  it('disables Next on the last page', () => {
    render(<Pagination page={5} total={5} onChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Previous' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('disables both buttons when total is 1', () => {
    render(<Pagination page={1} total={1} onChange={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });
});
