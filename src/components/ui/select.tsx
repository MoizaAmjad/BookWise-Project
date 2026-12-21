import type { SelectHTMLAttributes } from "react";

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { label: string; options: Array<{ value: string; label: string }> };

export function Select({ id, label, options, ...props }: SelectProps) {
  const fieldId = id ?? props.name;
  return <div className="field"><label htmlFor={fieldId}>{label}</label><select id={fieldId} {...props}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>;
}
