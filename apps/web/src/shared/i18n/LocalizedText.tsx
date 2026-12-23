import styles from "./LocalizedText.module.scss";

export function LocalizedText({ text, alternate }: { text: string; alternate: string }) {
  return (
    <span className={styles.text} data-alternate={alternate}>
      <span>{text}</span>
    </span>
  );
}
