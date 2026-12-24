import styles from "./StableAuthText.module.scss";

export function StableAuthText({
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
          <span key={alternative} className={styles.measurement} aria-hidden="true">
            {alternative}
          </span>
        ))}
    </span>
  );
}
