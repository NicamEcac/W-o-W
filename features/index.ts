/**
 * Features Module Root
 * Organizes domain-specific state and logic for Whispers of War.
 */

export const FEATURE_FLAGS = {
  REGISTRATION_ENABLED: false, // Activated in Part 2
  BRACKETS_ENABLED: false,    // Activated in subsequent parts
  MATCHES_ENABLED: false,     // Activated in subsequent parts
  STANDINGS_ENABLED: false,   // Activated in subsequent parts
} as const;
