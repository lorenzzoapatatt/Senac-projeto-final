import { clerkMiddleware } from "@clerk/nextjs/server";

const publishableKey = process.env.CLERK_PUBLISHABLE_KEY;
export default clerkMiddleware(publishableKey ? { publishableKey } : {});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
