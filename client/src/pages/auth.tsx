/**
 * ============================================================================
 * AUTH PAGE - Login & Registration
 * ============================================================================
 * 
 * Two-tab interface for:
 * - Login: Email + Password → POST /api/auth/login
 * - Register: Name + Email + Password + Role → POST /api/auth/register
 * 
 * On success, stores JWT token and redirects to home page.
 * ============================================================================
 */

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Eye, EyeOff } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import heroImage from "@/assets/hero-school.png";
import { apiPost, setToken } from "@/lib/queryClient";
import { useStore } from "@/lib/store";
import { PasswordStrengthIndicator } from "@/components/PasswordStrengthIndicator";
import { validatePassword } from "@/lib/passwordValidation";

// Login form schema
const loginSchema = z.object({
  email: z.string().email("Невалиден имейл адрес"),
  password: z.string().min(6, "Паролата трябва да е поне 6 символа"),
});

// Registration form schema
const registerSchema = z.object({
  name: z.string().min(2, "Името трябва да е поне 2 символа"),
  email: z.string().email("Невалиден имейл адрес"),
  password: z.string().min(6, "Паролата трябва да е поне 6 символа"),
  role: z.enum(["student", "teacher", "admin"]),
  class: z.string().optional(),
});

type LoginFormData = z.infer<typeof loginSchema>;
type RegisterFormData = z.infer<typeof registerSchema>;

interface AuthResponse {
  user: {
    id: string;
    name: string;
    email: string;
    role: "student" | "teacher" | "admin";
    class?: string;
  };
  token: string;
}

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { setCurrentUser, fetchPosts } = useStore();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Login form
  const loginForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  // Register form
  const registerForm = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: "student",
      class: "",
    },
  });

  /**
   * Handle login form submission
   * POST /api/auth/login
   */
  async function onLogin(data: LoginFormData) {
    setIsLoading(true);
    try {
      const response = await apiPost<AuthResponse>("/api/auth/login", data);

      // Store token and user
      setToken(response.token);
      setCurrentUser(response.user);

      // Fetch posts for the new user
      await fetchPosts();

      toast({
        title: "Добре дошли!",
        description: `Влязохте като ${response.user.name}`,
      });

      setLocation("/");
    } catch (error: any) {
      toast({
        title: "Грешка при вход",
        description: error.message || "Невалидни данни за вход",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  /**
   * Handle registration form submission
   * POST /api/auth/register
   */
  async function onRegister(data: RegisterFormData) {
    setIsLoading(true);
    try {
      // Only include class if role is student and class is provided
      const payload = {
        ...data,
        class: data.role === "student" && data.class ? data.class : undefined,
      };

      const response = await apiPost<AuthResponse>("/api/auth/register", payload);

      // Store token and user
      setToken(response.token);
      setCurrentUser(response.user);

      toast({
        title: "Регистрацията е успешна!",
        description: "Добре дошли в платформата",
      });

      setLocation("/");
    } catch (error: any) {
      toast({
        title: "Грешка при регистрация",
        description: error.message || "Неуспешна регистрация",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  const selectedRole = registerForm.watch("role");
  const watchedPassword = registerForm.watch("password");
  const passwordValidation = validatePassword(watchedPassword || "");
  const isPasswordValid = passwordValidation.isValid;
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);

  return (
    <div className="h-screen w-full flex overflow-hidden relative">
      {/* Theme toggle in top-right corner */}
      <div className="absolute top-4 right-4 z-50 lg:right-[calc(50%+1rem)]">
        <ThemeToggle />
      </div>

      <div className="w-full lg:w-1/2 h-full flex flex-col items-center justify-center overflow-y-auto scrollbar-hide p-8 bg-background">
        <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[400px]">
          <div className="flex flex-col space-y-2 text-center">
            <h1 className="text-3xl font-bold font-serif text-primary">Scholastic</h1>
            <p className="text-sm text-muted-foreground">
              Влезте в платформата за училищни обяви
            </p>
          </div>

          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Вход</TabsTrigger>
              <TabsTrigger value="register">Регистрация</TabsTrigger>
            </TabsList>

            {/* LOGIN TAB */}
            <TabsContent value="login">
              <Card>
                <CardHeader>
                  <CardTitle>Вход в системата</CardTitle>
                  <CardDescription>
                    Въведете вашите данни за достъп
                  </CardDescription>
                </CardHeader>
                <Form {...loginForm}>
                  <form onSubmit={loginForm.handleSubmit(onLogin)}>
                    <CardContent className="space-y-4">
                      <FormField
                        control={loginForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Имейл</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="name@school.bg"
                                type="email"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={loginForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Парола</FormLabel>
                            <FormControl>
                              <div className="relative w-full">
                                <Input
                                  type={showPassword ? "text" : "password"}
                                  placeholder="••••••••"
                                  className="pr-10"
                                  {...field}
                                />
                                <button
                                  type="button"
                                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 focus:outline-none"
                                  onClick={() => setShowPassword(!showPassword)}
                                >
                                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                </button>
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                    <CardFooter>
                      <Button
                        type="submit"
                        className="w-full"
                        disabled={isLoading}
                      >
                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Вход
                      </Button>
                    </CardFooter>
                  </form>
                </Form>
              </Card>
            </TabsContent>

            {/* REGISTER TAB */}
            <TabsContent value="register">
              <Card>
                <CardHeader>
                  <CardTitle>Регистрация</CardTitle>
                  <CardDescription>
                    Създайте нов профил в системата
                  </CardDescription>
                </CardHeader>
                <Form {...registerForm}>
                  <form onSubmit={registerForm.handleSubmit(onRegister)}>
                    <CardContent className="space-y-4">
                      <FormField
                        control={registerForm.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Име</FormLabel>
                            <FormControl>
                              <Input placeholder="Иван Иванов" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={registerForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Имейл</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="name@school.bg"
                                type="email"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={registerForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Парола</FormLabel>
                            <FormControl>
                              <div className="relative w-full">
                                <Input
                                  type={showPassword ? "text" : "password"}
                                  placeholder="••••••••"
                                  className="pr-10"
                                  {...field}
                                  onFocus={() => setIsPasswordFocused(true)}
                                  onBlur={() => setIsPasswordFocused(false)}
                                />
                                <button
                                  type="button"
                                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 focus:outline-none"
                                  onClick={() => setShowPassword(!showPassword)}
                                >
                                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                </button>
                              </div>
                            </FormControl>
                            <PasswordStrengthIndicator
                              password={field.value || ""}
                              isVisible={isPasswordFocused}
                            />
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={registerForm.control}
                        name="role"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Роля</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Изберете роля" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="student">Ученик</SelectItem>
                                <SelectItem value="teacher">Учител</SelectItem>
                                <SelectItem value="admin">Администратор</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {selectedRole === "student" && (
                        <FormField
                          control={registerForm.control}
                          name="class"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Клас</FormLabel>
                              <FormControl>
                                <Input placeholder="напр. 10А" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}
                    </CardContent>
                    <CardFooter>
                      <Button
                        type="submit"
                        className="w-full"
                        disabled={isLoading || !isPasswordValid}
                      >
                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Регистрация
                      </Button>
                    </CardFooter>
                  </form>
                </Form>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Hero section */}
      <div className="hidden lg:flex w-1/2 h-full flex-col bg-muted p-10 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-primary/90 mix-blend-multiply" />
        <img
          src={heroImage}
          alt="School"
          className="absolute inset-0 h-full w-full object-cover mix-blend-overlay opacity-50"
        />
        <div className="relative z-20 flex items-center text-lg font-medium">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="mr-2 h-6 w-6"
          >
            <path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" />
          </svg>
          Scholastic Inc.
        </div>
        <div className="relative z-20 mt-auto">
          <blockquote className="space-y-2">
            <p className="text-lg font-serif italic">
              "Образованието е най-мощното оръжие, което можете да използвате, за да промените света."
            </p>
            <footer className="text-sm">Нелсън Мандела</footer>
          </blockquote>
        </div>
      </div>
    </div>
  );
}
