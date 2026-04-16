/**
 * ============================================================================
 * PASSWORD VALIDATION UTILITY
 * ============================================================================
 * 
 * Validates password strength by checking for:
 * - Minimum 8 characters
 * - At least 1 uppercase letter (A-Z)
 * - At least 1 lowercase letter (a-z)
 * - At least 1 digit (0-9)
 * - At least 1 special character (!@#$%^&*)
 * ============================================================================
 */

export interface PasswordValidationResult {
    isValid: boolean;
    hasMinLength: boolean;
    hasUppercase: boolean;
    hasLowercase: boolean;
    hasNumber: boolean;
    hasSpecial: boolean;
}

/**
 * Validates a password against strength requirements
 * @param password - The password to validate
 * @returns Object containing validation results for each requirement
 */
export function validatePassword(password: string): PasswordValidationResult {
    const hasMinLength = password.length >= 8;
    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecial = /[!@#$%^&*_]/.test(password);

    const isValid = hasMinLength && hasUppercase && hasLowercase && hasNumber && hasSpecial;

    return {
        isValid,
        hasMinLength,
        hasUppercase,
        hasLowercase,
        hasNumber,
        hasSpecial,
    };
}
