import EmptyState from './EmptyState.jsx';
import LoadingLine from './LoadingLine.jsx';

export default function DataTable({
  columns,
  rows = [],
  loading = false,
  emptyTitle = 'Nothing to show yet',
  emptyDescription = 'Records will appear here as they are added.'
}) {
  if (loading) return <LoadingLine />;
  if (!rows.length) return <EmptyState title={emptyTitle} description={emptyDescription} />;

  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead><tr>{columns.map(column => <th key={column.key}>{column.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row._id || row.id || index}>
              {columns.map(column => <td key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
