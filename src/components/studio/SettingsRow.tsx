import styles from "./SettingsDialog.module.css";

export function Row({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <div className={styles.row}>
      <div><strong>{title}</strong>{description && <p>{description}</p>}</div>
      {children && <div className={styles.control}>{children}</div>}
    </div>
  );
}
