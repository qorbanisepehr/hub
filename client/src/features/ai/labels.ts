import { AI_CAPABILITIES, AI_DRIVERS } from "./types";

/**
 * Presentation helpers over the wire vocabulary in `types.ts`.
 *
 * They live here — not inside a component file — because three presentation
 * surfaces ask the same questions: the tables' columns, the provider cards,
 * and the headline tiles. A driver the server adds later falls back to the
 * raw value rather than disappearing, which keeps the settings readable
 * while the dictionary catches up.
 */
export const driverLabel = (driver: string): string =>
    AI_DRIVERS.find((d) => d.value === driver)?.label ?? driver;

export const isKeyless = (driver: string): boolean =>
    AI_DRIVERS.find((d) => d.value === driver)?.keyless === true;

export const capabilityLabel = (capability: string): string =>
    AI_CAPABILITIES.find((c) => c.value === capability)?.label ?? capability;
