import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { CityCandidate } from '../services/weatherApi';
import { CityCandidates } from './CityCandidates';

const CANDIDATES: CityCandidate[] = [
  {
    id: 1,
    name: 'Moscow',
    admin1: 'Moscow',
    country: 'Russia',
    latitude: 55.7558,
    longitude: 37.6173,
    timezone: 'Europe/Moscow',
  },
  {
    id: 2,
    name: 'Moscow',
    admin1: 'Idaho',
    country: 'United States',
    latitude: 46.7324,
    longitude: -117.0002,
    timezone: 'America/Los_Angeles',
  },
];

describe('CityCandidates — idle, loading, and empty states', () => {
  it('does not render the candidate list when status is idle', () => {
    render(<CityCandidates candidates={CANDIDATES} onSelect={vi.fn()} status="idle" />);

    expect(
      screen.queryByRole('list', { name: /результаты поиска городов/iu }),
    ).not.toBeInTheDocument();
  });

  it('shows a loading indicator when status is loading', () => {
    render(<CityCandidates candidates={[]} onSelect={vi.fn()} status="loading" />);

    expect(screen.getByText(/поиск городов…/iu)).toBeInTheDocument();
  });

  it('shows an empty-result message when search succeeds with no candidates', () => {
    render(<CityCandidates candidates={[]} onSelect={vi.fn()} status="success" />);

    expect(screen.getByText(/подходящих городов не найдено/iu)).toBeInTheDocument();
  });
});

describe('CityCandidates — candidate details, aria-pressed, and selection', () => {
  it('renders city, region, country, tracks aria-pressed, and calls onSelect', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(
      <CityCandidates
        candidates={CANDIDATES}
        onSelect={onSelect}
        status="success"
        selectedCityId={2}
      />,
    );

    const list = screen.getByRole('list', { name: /результаты поиска городов/iu });
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(2);

    const russiaButton = within(items[0]).getByRole('button', {
      name: /moscow.*moscow, russia/iu,
    });
    const idahoButton = within(items[1]).getByRole('button', {
      name: /moscow.*idaho, united states/iu,
    });

    expect(russiaButton).toHaveAttribute('aria-pressed', 'false');
    expect(idahoButton).toHaveAttribute('aria-pressed', 'true');

    await user.click(russiaButton);
    expect(onSelect).toHaveBeenCalledWith(CANDIDATES[0]);
  });
});
