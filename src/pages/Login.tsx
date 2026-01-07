import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/components/AuthContext";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { Chrome } from "lucide-react";
import AuthForm from "@/components/AuthForm";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Info, AlertCircle } from "lucide-react";

const Login = () => {
  const { user, signInWithGoogle, loading, needsPasswordReset } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && !loading && !needsPasswordReset) {
      navigate("/");
    } else if (user && needsPasswordReset) {
      navigate("/change-password");
    }
  }, [user, loading, needsPasswordReset, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-lg text-gray-700 dark:text-gray-300">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
      <div className="w-full max-w-md space-y-6">
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Welcome Back!</CardTitle>
            <CardDescription>Sign in to access the Timetable Generator.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <AuthForm />
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
              </div>
            </div>
            <Button onClick={signInWithGoogle} className="w-full" variant="outline">
              <Chrome className="mr-2 h-4 w-4" /> Sign in with Google
            </Button>
          </CardContent>
        </Card>
        
        <Alert>
          <Info className="h-4 w-4" />
          <AlertTitle>Faculty Login</AlertTitle>
          <AlertDescription>
            Faculty members with <strong>@school.com</strong> email addresses will automatically receive admin privileges upon sign up.
          </AlertDescription>
        </Alert>
        
        {/* Show Firebase configuration error if needed */}
        {!import.meta.env.VITE_FIREBASE_API_KEY || import.meta.env.VITE_FIREBASE_API_KEY.startsWith("your_actual_") ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Firebase Not Configured</AlertTitle>
            <AlertDescription>
              This application requires Firebase to be configured. Please follow the instructions in the README.md file to set up Firebase.
            </AlertDescription>
          </Alert>
        ) : null}
      </div>
    </div>
  );
};

export default Login;