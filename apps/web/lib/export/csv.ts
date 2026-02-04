/**
 * Generic CSV export utility.
 *
 * Converts an array of objects to CSV and triggers a download in the browser.
 */

interface CsvColumn<T> {
  /** Header label for the column */
  header: string;
  /** Function to extract the cell value from a row */
  accessor: (row: T) => string | number | null | undefined;
}

export function escapeCsvField(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function toCsv<T>(
  data: T[],
  columns: CsvColumn<T>[],
): string {
  const header = columns.map((c) => escapeCsvField(c.header)).join(",");
  const rows = data.map((row) =>
    columns
      .map((col) => {
        const value = col.accessor(row);
        if (value == null) return "";
        return escapeCsvField(String(value));
      })
      .join(","),
  );
  return [header, ...rows].join("\n");
}

export function downloadCsv(csv: string, filename: string): void {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * One-call export: convert data to CSV and trigger download.
 */
export function exportToCsv<T>(
  data: T[],
  columns: CsvColumn<T>[],
  filename: string,
): void {
  const csv = toCsv(data, columns);
  downloadCsv(csv, filename);
}
