import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { deviceWaLink } from "@/lib/whatsapp";
import { Toaster } from "@/components/ui/sonner";
import { CartProvider } from "@/lib/cart";
import { catalogQuery } from "@/lib/catalog";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { MobileCartBar } from "@/components/site/MobileCartBar";
import { WhatsAppWidget } from "@/components/site/WhatsAppWidget";
import { AuthProvider } from "@/lib/auth";
import { getShareOrigin } from "@/lib/share-origin.functions";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: async () => ({ shareOrigin: await getShareOrigin() }),
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Mwanainchi — Fresh Cuts, Bold Flavours, Delivered" },
      { name: "description", content: "Premium butchery, groceries and prepared meals delivered across Nairobi." },
      { property: "og:title", content: "Mwanainchi — Fresh Cuts, Bold Flavours, Delivered" },
      { property: "og:description", content: "Premium butchery, groceries and prepared meals delivered across Nairobi." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=Manrope:wght@400;500;600;700;800&display=swap" },
    ],
  }),
  loader: async ({ context }) => (await context.queryClient.ensureQueryData(catalogQuery)).settings?.announcement ?? "",
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  useWhatsAppDeviceLinks();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
      <CartProvider>
        <Shell>
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <Outlet />
        </Shell>
        <Toaster position="top-center" />
      </CartProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const announcement = Route.useLoaderData();
  const privatePortal = useRouterState({select: state => state.location.pathname.startsWith('/admin')});
  if (privatePortal) return <main className="min-h-screen bg-background">{children}</main>;
  return (
    <div className="flex min-h-screen flex-col">
      <Header announcement={announcement || undefined} />
      <main className="flex-1">{children}</main>
      <Footer />
      <MobileCartBar />
      <WhatsAppWidget />
    </div>
  );
}

/** Send every WhatsApp link to the app on phones and to WhatsApp Web on computers. */
function useWhatsAppDeviceLinks() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href^='https://wa.me/']") as HTMLAnchorElement | null;
      if (!a) return;
      const target = deviceWaLink(a.href, navigator.userAgent);
      if (target === a.href) return;
      e.preventDefault();
      if (target.startsWith("whatsapp://")) {
        const fallback = window.setTimeout(() => { if (!document.hidden) window.location.href = a.href; }, 1500);
        window.addEventListener("pagehide", () => window.clearTimeout(fallback), { once: true });
        window.location.href = target;
      } else {
        window.open(target, "_blank", "noopener,noreferrer");
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
}
