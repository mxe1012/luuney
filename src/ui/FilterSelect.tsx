import type { FilterSelectProps } from "../types/prop_types";

// a pill-shaped dropdown of filter options, labelled for screen readers since it has no visible label
export default function FilterSelect({value, options, label, className = "PillButton", onChange}: FilterSelectProps) {
    return (
        <select value={value} className={className} onChange={onChange} aria-label={label}>
            {options.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
            ))}
        </select>
    )
}
