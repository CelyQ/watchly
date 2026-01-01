"use client";

import { useMutation } from "@tanstack/react-query";
import { signIn, signUp } from "@/lib/auth-client";
import { useState } from "react";

const isDev = process.env.NODE_ENV === "development";

export default function SignInPage() {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [isSignUp, setIsSignUp] = useState(false);

	const googleSignInMutation = useMutation({
		mutationFn: async () => {
			await signIn.social({
				provider: "google",
				callbackURL: "/",
			});
		},
		onError: (error) => {
			console.error("Sign in error:", error);
		},
	});

	const appleSignInMutation = useMutation({
		mutationFn: async () => {
			await signIn.social({
				provider: "apple",
				callbackURL: "/",
			});
		},
		onError: (error) => {
			console.error("Sign in error:", error);
		},
	});

	const passwordAuthMutation = useMutation({
		mutationFn: async () => {
			if (isSignUp) {
				await signUp.email({
					email,
					password,
					name: email.split("@")[0], // Use email prefix as name
				});
			} else {
				await signIn.email({
					email,
					password,
				});
			}
			// Redirect after successful auth
			window.location.href = "/";
		},
		onError: (error) => {
			console.error("Password auth error:", error);
			alert(
				`${isSignUp ? "Sign up" : "Sign in"} failed: ${
					error instanceof Error ? error.message : "Unknown error"
				}`,
			);
		},
	});

	const handleGoogleSignIn = () => {
		googleSignInMutation.mutate();
	};

	const handleAppleSignIn = () => {
		appleSignInMutation.mutate();
	};

	const handlePasswordAuth = (e: React.FormEvent) => {
		e.preventDefault();
		if (!email || !password) {
			alert("Please enter both email and password");
			return;
		}
		passwordAuthMutation.mutate();
	};

	return (
		<div className="flex min-h-screen items-center justify-center bg-background p-4">
			<div className="w-full max-w-sm space-y-8">
				<div className="text-center">
					<h1 className="text-2xl font-semibold tracking-tight">Welcome</h1>
					<p className="mt-2 text-sm text-muted-foreground">
						Sign in to continue
					</p>
				</div>

				{isDev && (
					<div className="rounded-lg border border-yellow-500/20 bg-yellow-500/10 p-4">
						<h2 className="mb-3 text-lg font-medium text-yellow-600 dark:text-yellow-400">
							{isSignUp ? "Sign Up (Dev Only)" : "Sign In (Dev Only)"}
						</h2>
						<form onSubmit={handlePasswordAuth} className="space-y-3">
							<div>
								<label
									htmlFor="email"
									className="block text-sm font-medium text-foreground"
								>
									Email
								</label>
								<input
									id="email"
									type="email"
									value={email}
									onChange={(e) => setEmail(e.target.value)}
									required
									className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
									placeholder="you@example.com"
								/>
							</div>
							<div>
								<label
									htmlFor="password"
									className="block text-sm font-medium text-foreground"
								>
									Password
								</label>
								<input
									id="password"
									type="password"
									value={password}
									onChange={(e) => setPassword(e.target.value)}
									required
									className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
									placeholder="••••••••"
								/>
							</div>
							<button
								type="submit"
								disabled={passwordAuthMutation.isPending}
								className="w-full rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-card-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-50 disabled:cursor-not-allowed"
							>
								{passwordAuthMutation.isPending
									? "Processing..."
									: isSignUp
										? "Sign Up"
										: "Sign In"}
							</button>
							<button
								type="button"
								onClick={() => setIsSignUp(!isSignUp)}
								className="w-full text-sm text-muted-foreground hover:text-foreground"
							>
								{isSignUp
									? "Already have an account? Sign in"
									: "Don't have an account? Sign up"}
							</button>
						</form>
					</div>
				)}

				{isDev && (
					<div className="relative">
						<div className="absolute inset-0 flex items-center">
							<div className="w-full border-t border-border"></div>
						</div>
						<div className="relative flex justify-center text-xs uppercase">
							<span className="bg-background px-2 text-muted-foreground">
								Or continue with
							</span>
						</div>
					</div>
				)}

				<div className="space-y-3">
					<button
						type="button"
						onClick={handleGoogleSignIn}
						disabled={googleSignInMutation.isPending}
						className="flex w-full items-center justify-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium text-card-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-50 disabled:cursor-not-allowed"
					>
						{googleSignInMutation.isPending ? (
							<>
								<svg
									className="h-5 w-5 animate-spin"
									xmlns="http://www.w3.org/2000/svg"
									fill="none"
									viewBox="0 0 24 24"
									aria-hidden="true"
								>
									<circle
										className="opacity-25"
										cx="12"
										cy="12"
										r="10"
										stroke="currentColor"
										strokeWidth="4"
									/>
									<path
										className="opacity-75"
										fill="currentColor"
										d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
									/>
								</svg>
								<span>Signing in...</span>
							</>
						) : (
							<>
								<svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
									<path
										fill="#4285F4"
										d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
									/>
									<path
										fill="#34A853"
										d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
									/>
									<path
										fill="#FBBC05"
										d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
									/>
									<path
										fill="#EA4335"
										d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
									/>
								</svg>
								<span>Sign in with Google</span>
							</>
						)}
					</button>

					<button
						type="button"
						onClick={handleAppleSignIn}
						disabled={appleSignInMutation.isPending}
						className="flex w-full items-center justify-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium text-card-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-50 disabled:cursor-not-allowed"
					>
						{appleSignInMutation.isPending ? (
							<>
								<svg
									className="h-5 w-5 animate-spin"
									xmlns="http://www.w3.org/2000/svg"
									fill="none"
									viewBox="0 0 24 24"
									aria-hidden="true"
								>
									<circle
										className="opacity-25"
										cx="12"
										cy="12"
										r="10"
										stroke="currentColor"
										strokeWidth="4"
									/>
									<path
										className="opacity-75"
										fill="currentColor"
										d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
									/>
								</svg>
								<span>Signing in...</span>
							</>
						) : (
							<>
								<svg
									className="h-5 w-5"
									viewBox="0 0 24 24"
									fill="currentColor"
									aria-hidden="true"
								>
									<path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
								</svg>
								<span>Sign in with Apple</span>
							</>
						)}
					</button>
				</div>
			</div>
		</div>
	);
}
