export function formatMessage(template: string, values: Readonly<Record<string, string>>) {
  return template.replace(/\{(\w+)\}/g, (placeholder, key: string) => values[key] ?? placeholder);
}
