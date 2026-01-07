import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "./AuthContext";
import { showError } from "@/utils/toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Info } from "lucide-react";
import { Eye, EyeOff } from "lucide-react";

const AuthForm = () => {
  const { signUpWithEmail, signInWithEmail, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [formLoading, setFormLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      if (isSignUp) {
        await signUpWithEmail(email, password);
      } else {
        await signInWithEmail(email, password);
      }
    } catch (error) {
      // Error handled by AuthContext, just prevent further action
    } finally {
      setFormLoading(false);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">{isSignUp ? "Create an Account" : "Sign In"}</CardTitle>
        <CardDescription>
          {isSignUp ? "Enter your email and password to create an account." : "Enter your email and password to sign in."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input 
              id="email" 
              type="email" 
              placeholder="m@example.com" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              required 
              disabled={loading || formLoading} 
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input 
                id="password" 
                type={showPassword ? "text" : "password"} 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                required 
                disabled={loading || formLoading} 
                className="pr-10" 
              />
              <Button 
                type="button" 
                variant="ghost" 
                size="sm" 
                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent" 
                onClick={() => setShowPassword(!showPassword)} 
                disabled={loading || formLoading}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4 text-gray-500" />
                ) : (
                  <Eye className="h-4 w-4 text-gray-500" />
                )}
              </Button>
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={loading || formLoading}>
            {formLoading ? (isSignUp ? "Signing Up..." : "Signing In...") : (isSignUp ? "Sign Up" : "Sign In")}
          </Button>
        </form>
        
        <Alert className="mt-4">
          <Info className="h-4 w-4" />
          <AlertTitle>Faculty Members</AlertTitle>
          <AlertDescription>
            Faculty members with <strong>@school.com</strong> emails must use <strong>"Admin"</strong> as their password.
            This password is fixed and cannot be changed.
          </AlertDescription>
        </Alert>
        
        <div className="mt-4 text-center text-sm">
          {isSignUp ? "Already have an account? " : "Don't have an account? "}
          <Button variant="link" onClick={() => setIsSignUp(!isSignUp)} disabled={loading || formLoading}>
            {isSignUp ? "Sign In" : "Sign Up"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default AuthForm;