import { SEVERITY_LEVELS } from '../config/options';

interface Props {
  name: string;
  value: number | null;
  disabled?: boolean;
  onChange: (value: number) => void;
}

export function SeverityPicker({ name, value, disabled, onChange }: Props) {
  return (
    <fieldset className="severity" disabled={disabled}>
      <legend>Severity</legend>
      <div className="severity__options">
        {SEVERITY_LEVELS.map((lvl) => (
          <label
            key={lvl.value}
            className={`severity__option${value === lvl.value ? ' is-selected' : ''}`}
            title={lvl.hint}
          >
            <input
              type="radio"
              name={name}
              value={lvl.value}
              checked={value === lvl.value}
              onChange={() => onChange(lvl.value)}
            />
            <span>{lvl.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
