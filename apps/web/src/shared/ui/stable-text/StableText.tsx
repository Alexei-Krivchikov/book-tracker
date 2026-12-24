import styles from "./StableText.module.scss";

export function StableText({
  text,
  alternatives,
}: {
  text: string;
  alternatives: readonly string[];
}) {
  return (
    <span className={styles.text}>
      <span>{text}</span>
      {alternatives
        .filter((alternative) => alternative !== text)
        .map((alternative) => (
          <span
            key={alternative}
            className={styles.measurement}
            aria-hidden="true"
            data-text={alternative}
          />
        ))}
    </span>
  );
}
