/**
 * ============================================================================
 * PASSWORD STRENGTH INDICATOR COMPONENT
 * ============================================================================
 * 
 * Displays a visual checklist of password requirements with:
 * - Dropdown animation when password field is focused
 * - Absolute positioning to overlay without affecting layout
 * - Green checkmark (✓) when requirement is met
 * - Gray text when requirement is not met
 * ============================================================================
 */

import { validatePassword, PasswordValidationResult } from "@/lib/passwordValidation";
import { Check, X } from "lucide-react";

interface PasswordStrengthIndicatorProps {
    password: string;
    isVisible: boolean;
}

interface RequirementItemProps {
    isMet: boolean;
    label: string;
}

/**
 * Individual requirement item with dynamic styling
 */
function RequirementItem({ isMet, label }: RequirementItemProps) {
    return (
        <div className={`flex items-center gap-2 text-sm transition-colors duration-200 ${isMet ? "text-green-500" : "text-gray-400"
            }`}>
            {isMet ? (
                <Check className="h-4 w-4 text-green-500" />
            ) : (
                <X className="h-4 w-4 text-gray-400" />
            )}
            <span>{label}</span>
        </div>
    );
}

/**
 * Password strength indicator showing all requirements
 * Uses absolute positioning to overlay without affecting page layout
 */
import { AnimatePresence, motion } from "framer-motion";

export function PasswordStrengthIndicator({ password, isVisible }: PasswordStrengthIndicatorProps) {
    const validation = validatePassword(password);

    // Only show if focused, not fully valid, and user has started typing
    const shouldShow = isVisible && !validation.isValid && password.length > 0;

    const requirements: { key: keyof PasswordValidationResult; label: string }[] = [
        { key: "hasMinLength", label: "Минимум 8 символа" },
        { key: "hasUppercase", label: "Поне 1 главна буква (A-Z)" },
        { key: "hasLowercase", label: "Поне 1 малка буква (a-z)" },
        { key: "hasNumber", label: "Поне 1 цифра (0-9)" },
        { key: "hasSpecial", label: "Поне 1 специален символ (!@#$%^&*_)" },
    ];

    return (
        <AnimatePresence>
            {shouldShow && (
                <motion.div
                    initial={{ opacity: 0, height: 0, marginTop: 0 }}
                    animate={{ opacity: 1, height: "auto", marginTop: 8 }}
                    exit={{ opacity: 0, height: 0, marginTop: 0 }}
                    transition={{ duration: 0.2, ease: "easeInOut" }}
                    className="overflow-hidden"
                >
                    <div className="space-y-1 p-3 rounded-md bg-background border border-border shadow-sm">
                        <p className="text-xs font-medium text-muted-foreground mb-2">
                            Изисквания за парола:
                        </p>
                        {requirements.map((req) => (
                            <RequirementItem
                                key={req.key}
                                isMet={validation[req.key]}
                                label={req.label}
                            />
                        ))}
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

export { validatePassword };
