export const CONFIG_FILE: string;
export function parseYaml(text: string): Record<string, unknown>;
export function stringifyYaml(value: Record<string, unknown>): string;
export function readConfig(root: string): Record<string, unknown>;
