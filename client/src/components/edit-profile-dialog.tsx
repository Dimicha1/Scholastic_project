import { useState, useRef } from "react";
import { useStore } from "@/lib/store";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserAvatar } from "@/components/UserAvatar";
import { useToast } from "@/hooks/use-toast";
import { useDarkMode } from "@/hooks/useDarkMode";
import { Camera, Loader2, Check, RotateCcw } from "lucide-react";
import {
    PROFILE_BACKGROUNDS,
    getSelectedBackgroundId,
    setSelectedBackgroundId,
} from "@/lib/profile-backgrounds";

interface EditProfileDialogProps {
    children: React.ReactNode;
    onBackgroundChange?: () => void;
}

export function EditProfileDialog({ children, onBackgroundChange }: EditProfileDialogProps) {
    const { currentUser, updateProfile, uploadAvatar } = useStore();
    const { toast } = useToast();
    const { isDark } = useDarkMode();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [open, setOpen] = useState(false);
    const [name, setName] = useState(currentUser?.name || "");
    const [isSaving, setIsSaving] = useState(false);
    const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
    const [selectedBgId, setSelectedBgId] = useState(getSelectedBackgroundId());

    // Reset form when dialog opens
    const handleOpenChange = (isOpen: boolean) => {
        setOpen(isOpen);
        if (isOpen) {
            setName(currentUser?.name || "");
            setAvatarPreview(null);
            setSelectedBgId(getSelectedBackgroundId());
        }
    };

    // Handle avatar file selection
    const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (ev) => {
            setAvatarPreview(ev.target?.result as string);
        };
        reader.readAsDataURL(file);

        setIsUploadingAvatar(true);
        try {
            await uploadAvatar(file);
            toast({
                title: "Аватарът е обновен",
                description: "Профилната снимка беше променена успешно.",
            });
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Неуспешно качване на снимка";
            toast({
                title: "Грешка",
                description: message,
                variant: "destructive",
            });
            setAvatarPreview(null);
        } finally {
            setIsUploadingAvatar(false);
        }
    };

    // Handle background selection
    const handleBgSelect = (bgId: string) => {
        setSelectedBgId(bgId);
        setSelectedBackgroundId(bgId);
        onBackgroundChange?.();
    };

    // Handle save
    const handleSave = async () => {
        const trimmedName = name.trim();

        if (trimmedName.length < 2 || trimmedName.length > 50) {
            toast({
                title: "Невалидно име",
                description: "Името трябва да е между 2 и 50 символа.",
                variant: "destructive",
            });
            return;
        }

        if (trimmedName === currentUser?.name) {
            setOpen(false);
            return;
        }

        setIsSaving(true);
        try {
            await updateProfile({ name: trimmedName });
            toast({
                title: "Профилът е обновен",
                description: "Промените бяха запазени успешно.",
            });
            setOpen(false);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Неуспешно обновяване на профила";
            toast({
                title: "Грешка",
                description: message,
                variant: "destructive",
            });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                {children}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Редактиране на профил</DialogTitle>
                    <DialogDescription>
                        Променете вашето име, снимка или фон на профила.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-6 py-4">
                    {/* Avatar section */}
                    <div className="flex flex-col items-center gap-3">
                        <div
                            className="relative group cursor-pointer"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <UserAvatar
                                name={currentUser?.name || "?"}
                                image={avatarPreview || currentUser?.avatarUrl}
                                size="xl"
                                className="transition-opacity group-hover:opacity-75"
                            />
                            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                {isUploadingAvatar ? (
                                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                                ) : (
                                    <Camera className="w-6 h-6 text-foreground" />
                                )}
                            </div>
                        </div>
                        <button
                            type="button"
                            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isUploadingAvatar}
                        >
                            {isUploadingAvatar ? "Качване..." : "Смяна на снимка"}
                        </button>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleAvatarChange}
                        />
                    </div>

                    {/* Name field */}
                    <div className="grid gap-2">
                        <Label htmlFor="name">Име</Label>
                        <Input
                            id="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Вашето име"
                            maxLength={50}
                        />
                        <p className="text-xs text-muted-foreground">
                            {name.trim().length}/50 символа
                        </p>
                    </div>

                    {/* Email (read-only) */}
                    <div className="grid gap-2">
                        <Label htmlFor="email" className="text-muted-foreground">Имейл</Label>
                        <Input
                            id="email"
                            value={currentUser?.email || ""}
                            disabled
                            className="opacity-60"
                        />
                        <p className="text-xs text-muted-foreground">
                            Имейлът не може да бъде променен.
                        </p>
                    </div>

                    {/* Background picker */}
                    <div className="grid gap-3">
                        <div className="flex items-center justify-between">
                            <Label>Фон на профила</Label>
                            {selectedBgId !== "default" && (
                                <button
                                    type="button"
                                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                                    onClick={() => handleBgSelect("default")}
                                >
                                    <RotateCcw className="w-3 h-3" />
                                    По подразбиране
                                </button>
                            )}
                        </div>
                        <div className="grid grid-cols-4 gap-2">
                            {PROFILE_BACKGROUNDS.map((bg) => {
                                const isSelected = bg.id === selectedBgId;
                                const gradientClass = isDark ? bg.dark : bg.light;
                                return (
                                    <button
                                        key={bg.id}
                                        type="button"
                                        onClick={() => handleBgSelect(bg.id)}
                                        className={`relative h-12 rounded-lg transition-all duration-200 ${gradientClass} ${isSelected
                                                ? "ring-2 ring-primary ring-offset-2 ring-offset-background scale-105"
                                                : "hover:scale-105 hover:ring-1 hover:ring-border"
                                            }`}
                                        title={bg.label}
                                    >
                                        {isSelected && (
                                            <div className="absolute inset-0 flex items-center justify-center">
                                                <Check className="w-4 h-4 text-white drop-shadow-md" />
                                            </div>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => setOpen(false)}
                        disabled={isSaving}
                    >
                        Отказ
                    </Button>
                    <Button
                        onClick={handleSave}
                        disabled={isSaving || name.trim().length < 2}
                    >
                        {isSaving ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Запазване...
                            </>
                        ) : (
                            "Запази"
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
