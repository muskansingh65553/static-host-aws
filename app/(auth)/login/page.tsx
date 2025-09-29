"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AuthCard } from "@/components/auth/AuthCard";
import { LoginForm } from "@/components/auth/LoginForm";
import { type LoginFormData } from "@/lib/validations";

export default function LoginPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const router = useRouter();

  // Check if user is already authenticated
  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        const response = await fetch('/api/auth/status');
        const data = await response.json();
        
        if (data.authenticated) {
          // User is already logged in, redirect to dashboard
          router.push('/dashboard');
          return;
        }
      } catch (error) {
        console.error('Error checking auth status:', error);
      } finally {
        setIsCheckingAuth(false);
      }
    };

    checkAuthStatus();
  }, [router]);

  const handleLogin = async (data: LoginFormData) => {
    console.log("🔐 Starting login process with data:", { email: data.email });
    setIsLoading(true);
    setError("");

    try {
      console.log("📡 Sending login request to /api/auth/login");
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      console.log("📥 Login response status:", response.status, response.statusText);
      const result = await response.json();
      console.log("📄 Login response data:", result);

      if (!response.ok) {
        console.error("❌ Login failed with error:", result.error);
        throw new Error(result.error || "Login failed");
      }

      console.log("✅ Login successful! Attempting redirect to dashboard...");
      console.log("🍪 Checking cookies after login:", document.cookie);
      
      // Redirect to dashboard on successful login
      console.log("🔄 Calling router.push('/dashboard')");
      router.push("/dashboard");
      console.log("✨ Router.push called successfully");
    } catch (err) {
      console.error("💥 Login error caught:", err);
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      console.log("🏁 Login process finished, setting loading to false");
      setIsLoading(false);
    }
  };

  // Show loading while checking authentication status
  if (isCheckingAuth) {
    return (
      <AuthCard
        title="Welcome back"
        subtitle="Checking authentication status..."
      >
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to your account to continue"
    >
      <LoginForm
        onSubmit={handleLogin}
        isLoading={isLoading}
        error={error}
      />
    </AuthCard>
  );
}
