import Link from "next/link";

function PlayStoreIcon() {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="currentColor"
			className="w-6 h-6"
			aria-hidden="true"
		>
			<path d="M3.609 1.814L13.792 12 3.61 22.186a.996.996 0 0 1-.61-.92V2.734a1 1 0 0 1 .609-.92zm10.89 10.893l2.302 2.302-10.937 6.333 8.635-8.635zm3.199-3.198l2.807 1.626a1 1 0 0 1 0 1.73l-2.808 1.626L15.206 12l2.492-2.491zM5.864 2.658L16.8 8.99l-2.302 2.302-8.634-8.634z" />
		</svg>
	);
}

function AppleIcon() {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="currentColor"
			className="w-6 h-6"
			aria-hidden="true"
		>
			<path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
		</svg>
	);
}

function CheckIcon() {
	return (
		<svg
			className="w-5 h-5 text-primary"
			fill="none"
			viewBox="0 0 24 24"
			stroke="currentColor"
			strokeWidth={2.5}
			aria-hidden="true"
		>
			<path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
		</svg>
	);
}

function FilmIcon() {
	return (
		<svg
			className="w-10 h-10"
			fill="none"
			viewBox="0 0 24 24"
			stroke="currentColor"
			strokeWidth={1.5}
			aria-hidden="true"
		>
			<path
				strokeLinecap="round"
				strokeLinejoin="round"
				d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 01-1.125-1.125M3.375 19.5h1.5C5.496 19.5 6 18.996 6 18.375m-2.625 0V5.625m0 12.75v-1.5c0-.621.504-1.125 1.125-1.125m18.375 2.625V5.625m0 12.75c0 .621-.504 1.125-1.125 1.125m1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125m0 3.75h-1.5A1.125 1.125 0 0118 18.375M20.625 4.5H3.375m17.25 0c.621 0 1.125.504 1.125 1.125M20.625 4.5h-1.5C18.504 4.5 18 5.004 18 5.625m3.75 0v1.5c0 .621-.504 1.125-1.125 1.125M3.375 4.5c-.621 0-1.125.504-1.125 1.125M3.375 4.5h1.5C5.496 4.5 6 5.004 6 5.625m-2.625 0v1.5c0 .621.504 1.125 1.125 1.125m0 0h1.5m-1.5 0c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125m1.5-3.75C5.496 8.25 6 7.746 6 7.125v-1.5M4.875 8.25C5.496 8.25 6 8.754 6 9.375v1.5m0-5.25v5.25m0-5.25C6 5.004 6.504 4.5 7.125 4.5h9.75c.621 0 1.125.504 1.125 1.125m1.125 2.625h1.5m-1.5 0A1.125 1.125 0 0118 7.125v-1.5m1.125 2.625c-.621 0-1.125.504-1.125 1.125v1.5m2.625-2.625c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125M18 5.625v5.25M7.125 12h9.75m-9.75 0A1.125 1.125 0 016 10.875M7.125 12C6.504 12 6 12.504 6 13.125m0-2.25C6 11.496 5.496 12 4.875 12M18 10.875c0 .621-.504 1.125-1.125 1.125M18 10.875c0 .621.504 1.125 1.125 1.125m-2.25 0c.621 0 1.125.504 1.125 1.125m-12 5.25v-5.25m0 5.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125m-12 0v-1.5c0-.621-.504-1.125-1.125-1.125M18 18.375v-5.25m0 5.25v-1.5c0-.621.504-1.125 1.125-1.125M18 13.125v1.5c0 .621.504 1.125 1.125 1.125M18 13.125c0-.621.504-1.125 1.125-1.125M6 13.125v1.5c0 .621-.504 1.125-1.125 1.125M6 13.125C6 12.504 5.496 12 4.875 12m-1.5 0h1.5m-1.5 0c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125M19.125 12h1.5m0 0c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125m-17.25 0h1.5m14.25 0h1.5"
			/>
		</svg>
	);
}

function HeartIcon() {
	return (
		<svg
			className="w-10 h-10"
			fill="none"
			viewBox="0 0 24 24"
			stroke="currentColor"
			strokeWidth={1.5}
			aria-hidden="true"
		>
			<path
				strokeLinecap="round"
				strokeLinejoin="round"
				d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
			/>
		</svg>
	);
}

function SparklesIcon() {
	return (
		<svg
			className="w-10 h-10"
			fill="none"
			viewBox="0 0 24 24"
			stroke="currentColor"
			strokeWidth={1.5}
			aria-hidden="true"
		>
			<path
				strokeLinecap="round"
				strokeLinejoin="round"
				d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z"
			/>
		</svg>
	);
}

const features = [
	{
		icon: FilmIcon,
		title: "Track Everything",
		description:
			"Movies, TV shows, seasons, episodes. Keep a complete history of what you've watched.",
	},
	{
		icon: HeartIcon,
		title: "Save Favorites",
		description:
			"Build your personal watchlist. Never forget that movie someone recommended.",
	},
	{
		icon: SparklesIcon,
		title: "Smart Recommendations",
		description:
			"Discover new content based on your taste. Your next obsession is waiting.",
	},
];

const benefits = [
	"Track unlimited movies & shows",
	"Sync across all your devices",
	"Beautiful, minimal interface",
	"Privacy-first approach",
];

export default function LandingPage() {
	return (
		<main className="relative min-h-screen overflow-hidden">
			{/* Noise overlay */}
			<div className="noise-overlay" />

			{/* Background effects */}
			<div className="fixed inset-0 grid-bg opacity-30" />
			<div className="fixed top-0 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[128px] -translate-y-1/2" />
			<div className="fixed bottom-0 right-1/4 w-96 h-96 bg-accent/20 rounded-full blur-[128px] translate-y-1/2" />

			{/* Content */}
			<div className="relative z-10">
				{/* Header */}
				<header className="container mx-auto px-6 py-6 flex items-center justify-between">
					<div className="flex items-center gap-2">
						<div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
							<div className="w-3 h-3 rounded-sm bg-primary" />
						</div>
						<span className="font-display font-bold text-xl tracking-tight">
							Watchly
						</span>
					</div>
					<Link
						href="/auth/sign-in"
						className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
					>
						Sign In
					</Link>
				</header>

				{/* Hero Section */}
				<section className="container mx-auto px-6 pt-20 pb-32 md:pt-32 md:pb-40">
					<div className="max-w-4xl mx-auto text-center">
						<div className="opacity-0 animate-fade-in-up">
							<span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-card border border-border text-sm font-medium text-muted-foreground mb-8">
								<span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
								Now available on iOS & Android
							</span>
						</div>

						<h1 className="opacity-0 animate-fade-in-up animation-delay-100 font-display font-extrabold text-5xl md:text-7xl lg:text-8xl tracking-tight leading-[0.95] mb-6">
							Track what you{" "}
							<span className="gradient-text">watch</span>
						</h1>

						<p className="opacity-0 animate-fade-in-up animation-delay-200 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-12 leading-relaxed">
							Never lose track of your favorite movies and TV shows. Watchly
							helps you organize, discover, and remember every binge-worthy
							moment.
						</p>

						{/* App Store Buttons */}
						<div className="opacity-0 animate-fade-in-up animation-delay-300 flex flex-col sm:flex-row items-center justify-center gap-4">
							<a
								href="https://apps.apple.com/app/watchly"
								target="_blank"
								rel="noopener noreferrer"
								className="group flex items-center gap-3 px-6 py-3.5 rounded-xl bg-foreground text-background font-semibold transition-all hover:scale-105 hover:shadow-xl hover:shadow-foreground/10"
							>
								<AppleIcon />
								<div className="text-left">
									<div className="text-[10px] uppercase tracking-wider opacity-70">
										Download on the
									</div>
									<div className="text-sm font-semibold -mt-0.5">App Store</div>
								</div>
							</a>

							<a
								href="https://play.google.com/store/apps/details?id=com.watchly"
								target="_blank"
								rel="noopener noreferrer"
								className="group flex items-center gap-3 px-6 py-3.5 rounded-xl bg-card border border-border font-semibold transition-all hover:scale-105 hover:bg-card/80 hover:border-border/80"
							>
								<PlayStoreIcon />
								<div className="text-left">
									<div className="text-[10px] uppercase tracking-wider text-muted-foreground">
										Get it on
									</div>
									<div className="text-sm font-semibold -mt-0.5">
										Google Play
									</div>
								</div>
							</a>
						</div>
					</div>
				</section>

				{/* Features Section */}
				<section className="container mx-auto px-6 py-20 md:py-32">
					<div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
						{features.map((feature, index) => (
							<div
								key={feature.title}
								className={`opacity-0 animate-fade-in-up animation-delay-${(index + 4) * 100} group relative p-8 rounded-2xl bg-card/50 border border-border backdrop-blur-sm transition-all hover:bg-card hover:border-border/80 hover:scale-[1.02]`}
							>
								<div className="w-16 h-16 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mb-6 text-primary group-hover:scale-110 transition-transform">
									<feature.icon />
								</div>
								<h3 className="font-display font-bold text-xl mb-3">
									{feature.title}
								</h3>
								<p className="text-muted-foreground leading-relaxed">
									{feature.description}
								</p>
							</div>
						))}
					</div>
				</section>

				{/* Benefits Section */}
				<section className="container mx-auto px-6 py-20 md:py-32">
					<div className="max-w-3xl mx-auto">
						<div className="text-center mb-16">
							<h2 className="font-display font-bold text-3xl md:text-5xl tracking-tight mb-4">
								Everything you need.{" "}
								<span className="text-muted-foreground">Nothing you don't.</span>
							</h2>
						</div>

						<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
							{benefits.map((benefit, index) => (
								<div
									key={benefit}
									className="flex items-center gap-4 p-4 rounded-xl bg-card/30 border border-border/50"
								>
									<div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
										<CheckIcon />
									</div>
									<span className="font-medium">{benefit}</span>
								</div>
							))}
						</div>
					</div>
				</section>

				{/* CTA Section */}
				<section className="container mx-auto px-6 py-20 md:py-32">
					<div className="relative max-w-4xl mx-auto text-center p-12 md:p-20 rounded-3xl bg-gradient-to-br from-card to-card/50 border border-border overflow-hidden">
						{/* Decorative elements */}
						<div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/2" />
						<div className="absolute bottom-0 left-0 w-64 h-64 bg-accent/10 rounded-full blur-[80px] translate-y-1/2 -translate-x-1/2" />

						<div className="relative">
							<h2 className="font-display font-bold text-3xl md:text-5xl tracking-tight mb-4">
								Ready to start tracking?
							</h2>
							<p className="text-muted-foreground text-lg mb-10 max-w-xl mx-auto">
								Join thousands of movie and TV lovers who never miss a moment.
								Download Watchly today.
							</p>

							<div className="flex flex-col sm:flex-row items-center justify-center gap-4">
								<a
									href="https://apps.apple.com/app/watchly"
									target="_blank"
									rel="noopener noreferrer"
									className="group flex items-center gap-3 px-6 py-3.5 rounded-xl bg-foreground text-background font-semibold transition-all hover:scale-105 glow"
								>
									<AppleIcon />
									<span>Download for iOS</span>
								</a>

								<a
									href="https://play.google.com/store/apps/details?id=com.watchly"
									target="_blank"
									rel="noopener noreferrer"
									className="group flex items-center gap-3 px-6 py-3.5 rounded-xl bg-card border border-border font-semibold transition-all hover:scale-105"
								>
									<PlayStoreIcon />
									<span>Download for Android</span>
								</a>
							</div>
						</div>
					</div>
				</section>

				{/* Footer */}
				<footer className="container mx-auto px-6 py-12 border-t border-border/50">
					<div className="flex flex-col md:flex-row items-center justify-between gap-6">
						<div className="flex items-center gap-2">
							<div className="w-6 h-6 rounded-md bg-primary/20 flex items-center justify-center">
								<div className="w-2 h-2 rounded-sm bg-primary" />
							</div>
							<span className="font-display font-semibold">Watchly</span>
						</div>

						<p className="text-sm text-muted-foreground">
							© {new Date().getFullYear()} Watchly. All rights reserved.
						</p>

						<div className="flex items-center gap-6 text-sm text-muted-foreground">
							<Link
								href="/auth/sign-in"
								className="hover:text-foreground transition-colors"
							>
								Sign In
							</Link>
						</div>
					</div>
				</footer>
			</div>
		</main>
	);
}
