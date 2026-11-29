const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;
const PHONE_REGEX = /^\+?[0-9\s\-()]{7,20}$/;

export interface LoginFormValues {
  email: string;
  password: string;
}

export interface RegisterFormValues {
  name: string;
  email: string;
  college: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

export type FormFieldErrors<T extends string> = Partial<Record<T, string>>;

export function validateEmailField(email: string): string | undefined {
  const trimmed = email.trim();
  if (!trimmed) {
    return 'Email is required';
  }
  if (trimmed.length > 254 || !EMAIL_REGEX.test(trimmed)) {
    return 'Please enter a valid email address';
  }
  return undefined;
}

export function validatePasswordComplexity(password: string): string | undefined {
  if (!password) {
    return 'Password is required';
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters';
  }
  if (password.length > 128) {
    return 'Password cannot exceed 128 characters';
  }
  if (!PASSWORD_COMPLEXITY_REGEX.test(password)) {
    return 'Include at least 1 uppercase letter, 1 lowercase letter, and 1 number';
  }
  return undefined;
}

export function validateLoginForm(values: LoginFormValues): {
  isValid: boolean;
  errors: FormFieldErrors<keyof LoginFormValues>;
} {
  const errors: FormFieldErrors<keyof LoginFormValues> = {};

  const emailError = validateEmailField(values.email);
  if (emailError) errors.email = emailError;

  if (!values.password) {
    errors.password = 'Password is required';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateRegisterForm(values: RegisterFormValues): {
  isValid: boolean;
  errors: FormFieldErrors<keyof RegisterFormValues>;
} {
  const errors: FormFieldErrors<keyof RegisterFormValues> = {};

  const trimmedName = values.name.trim();
  if (!trimmedName) {
    errors.name = 'Full name is required';
  } else if (trimmedName.length < 2) {
    errors.name = 'Name must be at least 2 characters';
  } else if (trimmedName.length > 80) {
    errors.name = 'Name cannot exceed 80 characters';
  }

  const emailError = validateEmailField(values.email);
  if (emailError) errors.email = emailError;

  const trimmedCollege = values.college.trim();
  if (!trimmedCollege) {
    errors.college = 'College or university name is required';
  } else if (trimmedCollege.length < 2) {
    errors.college = 'College name must be at least 2 characters';
  } else if (trimmedCollege.length > 120) {
    errors.college = 'College name cannot exceed 120 characters';
  }

  const trimmedPhone = values.phone.trim();
  if (trimmedPhone && !PHONE_REGEX.test(trimmedPhone)) {
    errors.phone = 'Enter a valid phone number (7-20 digits)';
  }

  const passwordError = validatePasswordComplexity(values.password);
  if (passwordError) errors.password = passwordError;

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password';
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
