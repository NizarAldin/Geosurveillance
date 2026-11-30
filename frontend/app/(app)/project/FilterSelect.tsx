"use client";

/* eslint-disable @next/next/no-img-element */
import styles from "./project.module.css";

type Props = {
  name: string;
  defaultValue: string;
  options: { value: string; label: string }[];
};

// Submits the surrounding GET form as soon as the choice changes.
export default function FilterSelect({ name, defaultValue, options }: Props) {
  return (
    <label className={styles.filter}>
      <img src="/assets/project-filter.svg" alt="" width={16} height={16} />
      <select
        name={name}
        defaultValue={defaultValue}
        aria-label="Filter status"
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
