/**
 * Forms UI Layer
 * Reserved for Part 2+ Registration form, Team verification, and Admin inputs.
 */

export * from './RegistrationForm';
export * from './RegistrationSuccess';

export interface FormProps {
  className?: string;
  onSubmit?: (data: unknown) => void;
}

