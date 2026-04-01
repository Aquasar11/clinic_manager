import { forwardRef } from "react";
import { isValidShamsi, todayShamsi } from "@/lib/dates";

interface Props {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  error?: string;
}

const ShamsiDateInput = forwardRef<HTMLInputElement, Props>(
  ({ value, onChange, placeholder, className, error }, ref) => {
    return (
      <div className="flex flex-col gap-1">
        <input
          ref={ref}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder ?? todayShamsi()}
          maxLength={10}
          className={`border rounded-md px-3 py-2 text-sm font-mono outline-none transition-colors focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
            error ? "border-red-400" : "border-slate-300"
          } ${className ?? ""}`}
        />
        {error && <p className="text-red-500 text-xs">{error}</p>}
      </div>
    );
  }
);

ShamsiDateInput.displayName = "ShamsiDateInput";
export default ShamsiDateInput;

export function validateShamsiDate(v: string): string | undefined {
  if (!v) return "Date is required.";
  if (!isValidShamsi(v)) return "Invalid date. Use format YYYY/MM/DD (Shamsi).";
  return undefined;
}
