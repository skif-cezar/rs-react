interface Props {
  page: number;
  total: number;
  onChange: (page: number) => void;
}

export const Pagination = ({ page, total, onChange }: Props) => (
  <nav className="pagination" aria-label="Pagination">
    <button
      type="button"
      className="button"
      disabled={page <= 1}
      onClick={() => onChange(page - 1)}
    >
      Previous
    </button>
    <span>
      Page {page} of {total}
    </span>
    <button
      type="button"
      className="button"
      disabled={page >= total}
      onClick={() => onChange(page + 1)}
    >
      Next
    </button>
  </nav>
);
