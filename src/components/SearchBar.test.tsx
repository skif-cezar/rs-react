import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Units } from '../types/weather';
import { SearchBar } from './SearchBar';

const renderSearchBar = (overrides: Partial<Parameters<typeof SearchBar>[0]> = {}) => {
  const props = {
    query: '',
    units: 'metric' as Units,
    onQueryChange: vi.fn(),
    onUnitsChange: vi.fn(),
    onSubmit: vi.fn(),
    isSubmitting: false,
    ...overrides,
  };

  const rendered = render(<SearchBar {...props} />);
  return { ...props, ...rendered };
};

const StatefulSearchBar = ({
  initialQuery = '',
  onQueryChange,
}: {
  initialQuery?: string;
  onQueryChange?: (value: string) => void;
}) => {
  const [query, setQuery] = useState(initialQuery);

  const handleChange = (value: string) => {
    setQuery(value);
    onQueryChange?.(value);
  };

  return (
    <SearchBar
      query={query}
      units="metric"
      onQueryChange={handleChange}
      onUnitsChange={vi.fn()}
      onSubmit={vi.fn()}
      isSubmitting={false}
    />
  );
};

describe('SearchBar — controlled input and unit buttons', () => {
  it('updates controlled input value and calls onQueryChange when typing', async () => {
    const user = userEvent.setup();
    const onQueryChange = vi.fn();
    render(<StatefulSearchBar onQueryChange={onQueryChange} />);

    const input = screen.getByRole('searchbox', { name: /город/iu });
    await user.type(input, 'Oslo');

    expect(input).toHaveValue('Oslo');
    expect(onQueryChange).toHaveBeenCalled();
  });

  it('reflects units in aria-pressed and calls onUnitsChange on click', async () => {
    const user = userEvent.setup();
    const { onUnitsChange, rerender } = renderSearchBar({ units: 'metric' });

    const metricButton = screen.getByRole('button', { name: /°c \(metric\)/iu });
    const imperialButton = screen.getByRole('button', { name: /°f \(imperial\)/iu });

    expect(metricButton).toHaveAttribute('aria-pressed', 'true');
    expect(imperialButton).toHaveAttribute('aria-pressed', 'false');

    await user.click(imperialButton);
    expect(onUnitsChange).toHaveBeenCalledWith('imperial');

    rerender(
      <SearchBar
        query=""
        units="imperial"
        onQueryChange={vi.fn()}
        onUnitsChange={onUnitsChange}
        onSubmit={vi.fn()}
        isSubmitting={false}
      />,
    );

    expect(metricButton).toHaveAttribute('aria-pressed', 'false');
    expect(imperialButton).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('SearchBar — submit and loading state', () => {
  it('calls onSubmit with current query when submitted', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderSearchBar({ query: 'Berlin' });

    await user.click(screen.getByRole('button', { name: /найти/iu }));
    expect(onSubmit).toHaveBeenCalledWith('Berlin');
  });

  it('disables the search button while isSubmitting is true', () => {
    renderSearchBar({ query: 'Berlin', isSubmitting: true });

    expect(screen.getByRole('button', { name: /поиск…|найти/iu })).toBeDisabled();
  });
});
