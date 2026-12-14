import { STATUS_OPTIONS } from '../config/options';
import type { Status } from '../lib/types';

interface Props {
  name: string;
  value: Status | undefined;
  disabled?: boolean;
  onChange: (value: Status) => void;
}

/** Tiga pilihan status sebagai tombol radio. */
export function StatusOptions({ name, value, disabled, onChange }: Props) {
  return (
    <div className="status-options" role="radiogroup" aria-label="Status">
      {STATUS_OPTIONS.map((opt) => (
        <label
          key={opt.value}
          className={`status-option status-option--${opt.value}${value === opt.value ? ' is-selected' : ''}`}
          title={opt.hint}
        >
          <input
            type="radio"
            name={name}
            value={opt.value}
            checked={value === opt.value}
            disabled={disabled}
            onChange={() => onChange(opt.value)}
          />
          <span>{opt.label}</span>
        </label>
      ))}
    </div>
  );
}
