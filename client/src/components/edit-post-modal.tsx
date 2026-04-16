import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useStore, Post } from "@/lib/store";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
    title: z.string().min(5, "Заглавието трябва да е поне 5 символа"),
    content: z.string().min(10, "Съдържанието трябва да е поне 10 символа"),
    visibilityScope: z.enum(["global", "teachers_only", "class_only"]),
    targetClass: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

interface EditPostModalProps {
    post: Post;
    isOpen: boolean;
    onClose: () => void;
}

export function EditPostModal({ post, isOpen, onClose }: EditPostModalProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { updatePost } = useStore();
    const { toast } = useToast();

    const form = useForm<FormData>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            title: post.title,
            content: post.content,
            visibilityScope: post.visibilityScope,
            targetClass: post.targetClass || "",
        },
    });

    // Reset form when post changes
    useEffect(() => {
        form.reset({
            title: post.title,
            content: post.content,
            visibilityScope: post.visibilityScope,
            targetClass: post.targetClass || "",
        });
    }, [post, form]);

    const selectedVisibility = form.watch("visibilityScope");

    async function onSubmit(values: FormData) {
        setIsSubmitting(true);
        try {
            await updatePost(post.id, {
                title: values.title,
                content: values.content,
                category: post.category, // Category cannot be changed
                visibilityScope: values.visibilityScope,
                targetClass: values.visibilityScope === "class_only" ? values.targetClass : undefined,
            });

            toast({
                title: "Успех",
                description: "Публикацията е обновена успешно",
            });

            onClose();
        } catch (error: any) {
            toast({
                title: "Грешка",
                description: error.message || "Неуспешно обновяване",
                variant: "destructive",
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-[520px] bg-background/95 backdrop-blur-sm">
                <DialogHeader>
                    <DialogTitle>Редактиране на публикация</DialogTitle>
                    <DialogDescription>
                        Променете заглавието, съдържанието или видимостта.
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="title"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Заглавие</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Заглавие..." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="visibilityScope"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Видимост</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Кой може да вижда?" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="global">Всички</SelectItem>
                                                <SelectItem value="teachers_only">Само Учители</SelectItem>
                                                <SelectItem value="class_only">Моят Клас</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            {selectedVisibility === "class_only" && (
                                <FormField
                                    control={form.control}
                                    name="targetClass"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Целеви клас</FormLabel>
                                            <FormControl>
                                                <Input placeholder="Напр. 10А" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            )}
                        </div>

                        <FormField
                            control={form.control}
                            name="content"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Съдържание</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Съдържание..."
                                            className="min-h-[150px] resize-none"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={onClose}>
                                Отказ
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Запази промените
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
