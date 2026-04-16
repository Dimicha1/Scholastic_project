/**
 * ============================================================================
 * CREATE POST DIALOG
 * ============================================================================
 * 
 * Form for creating new posts with:
 * - Title, content, category
 * - Visibility settings (global, teachers_only, class_only)
 * - Tags
 * - Optional file upload
 * 
 * Calls POST /api/posts on submit.
 * ============================================================================
 */

import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useStore } from "@/lib/store";
import { PlusCircle, Loader2, Upload, X, FileText, ImageIcon, CalendarDays, Clock, MapPin } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  title: z.string().min(5, "Заглавието трябва да е поне 5 символа"),
  content: z.string().min(10, "Съдържанието трябва да е поне 10 символа"),
  category: z.enum(["announcement", "event", "news", "urgent", "upcoming", "general"]),
  visibilityScope: z.enum(["global", "teachers_only", "class_only"]),
  targetClass: z.string().optional(),
  tags: z.string().optional(),
  eventDate: z.string().optional(),
  eventTime: z.string().optional(),
  eventPlace: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

interface CreatePostDialogProps {
  defaultClass?: string;
}

export function CreatePostDialog({ defaultClass }: CreatePostDialogProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { createPost, currentUser } = useStore();
  const { toast } = useToast();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      content: "",
      category: "general",
      visibilityScope: defaultClass ? "class_only" : "global",
      targetClass: defaultClass || "",
      tags: ""
    },
  });

  const selectedVisibility = form.watch("visibilityScope");
  const selectedCategory = form.watch("category");

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Грешка", description: "Файлът е твърде голям (макс. 5MB)", variant: "destructive" });
      return;
    }

    setSelectedFile(file);

    // Generate preview for images
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (ev) => setImagePreview(ev.target?.result as string);
      reader.readAsDataURL(file);
    } else {
      setImagePreview(null);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  /**
   * Handle form submission
   * Calls POST /api/posts with the form data
   */
  async function onSubmit(values: FormData) {
    if (!currentUser) return;

    setIsSubmitting(true);
    try {
      await createPost({
        title: values.title,
        content: values.content,
        category: values.category,
        visibilityScope: defaultClass ? "class_only" : values.visibilityScope,
        targetClass: defaultClass || (values.visibilityScope === "class_only" ? values.targetClass : undefined),
        tags: values.tags ? values.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        eventDate: (values.category === 'upcoming' || values.category === 'event') ? values.eventDate : undefined,
        eventTime: (values.category === 'upcoming' || values.category === 'event') ? values.eventTime : undefined,
        eventPlace: (values.category === 'upcoming' || values.category === 'event') ? values.eventPlace : undefined,
        file: selectedFile || undefined,
      });

      toast({
        title: "Публикацията е създадена",
        description: currentUser.role === 'student'
          ? "Вашата публикация изчаква одобрение от администратор."
          : "Публикацията е вече видима.",
      });

      setOpen(false);
      form.reset();
      removeFile();
    } catch (error: any) {
      toast({
        title: "Грешка",
        description: error.message || "Неуспешно създаване на публикация",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 shadow-lg hover:shadow-xl transition-all">
          <PlusCircle className="h-4 w-4" />
          Нова Публикация
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader className="pb-1">
          <DialogTitle>Създай нова публикация</DialogTitle>
          <DialogDescription>
            Споделете новина, събитие или важна информация с училището.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input placeholder="Заглавие..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className={defaultClass ? '' : 'grid grid-cols-2 gap-4'}>
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Категория</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Изберете категория" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="announcement">Обявление</SelectItem>
                        <SelectItem value="event">Събитие</SelectItem>
                        <SelectItem value="news">Новини</SelectItem>
                        <SelectItem value="urgent">Спешно</SelectItem>
                        <SelectItem value="upcoming">Предстоящи</SelectItem>
                        <SelectItem value="general">Общи</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {!defaultClass && (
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
              )}
            </div>

            {/* Event details — full-width row, shown for upcoming or event categories */}
            {(selectedCategory === 'upcoming' || selectedCategory === 'event') && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="eventDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm flex items-center gap-1.5 text-muted-foreground">
                        <CalendarDays className="h-3.5 w-3.5" />
                        Дата
                      </FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="eventTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm flex items-center gap-1.5 text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" />
                        Час
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="10:00" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="eventPlace"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm flex items-center gap-1.5 text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5" />
                        Място
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Кабинет 302" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            )}

            {defaultClass && (
              <p className="text-sm text-muted-foreground">
                Публикацията ще бъде видима само за <span className="font-semibold text-primary">{defaultClass}</span>
              </p>
            )}

            {(!defaultClass && selectedVisibility === "class_only") && (
              <FormField
                control={form.control}
                name="targetClass"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Целеви клас</FormLabel>
                    <div className="grid grid-cols-2 gap-3">
                      <Select
                        value={field.value?.replace(/[а-яА-Яa-zA-Z]/g, '') || ''}
                        onValueChange={(grade) => {
                          const letter = field.value?.replace(/[0-9]/g, '') || '';
                          field.onChange(grade + letter);
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Клас" />
                        </SelectTrigger>
                        <SelectContent>
                          {['8', '9', '10', '11', '12'].map((g) => (
                            <SelectItem key={g} value={g}>{g} клас</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select
                        value={field.value?.replace(/[0-9]/g, '') || ''}
                        onValueChange={(letter) => {
                          const grade = field.value?.replace(/[а-яА-Яa-zA-Z]/g, '') || '';
                          field.onChange(grade + letter);
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Паралелка" />
                        </SelectTrigger>
                        <SelectContent>
                          {['А', 'Б', 'В', 'Г', 'Д'].map((l) => (
                            <SelectItem key={l} value={l}>{l}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Textarea
                      placeholder="Съдържание..."
                      className="min-h-[70px] resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="tags"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Input placeholder="Тагове (спорт, 10А...)" className="h-9 text-sm" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* File Upload */}
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                {!selectedFile ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full h-9 gap-2 border-dashed text-xs"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Качи файл (макс. 5MB)
                  </Button>
                ) : (
                  <div className="flex items-center gap-2 h-9 px-2 border rounded-md bg-muted/30">
                    {imagePreview ? (
                      <ImageIcon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    ) : (
                      <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    )}
                    <span className="text-xs truncate flex-1">{selectedFile.name}</span>
                    <Button type="button" variant="ghost" size="icon" onClick={removeFile} className="h-6 w-6 shrink-0">
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
                Отказ
              </Button>
              <Button type="submit" size="sm" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Публикувай
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
