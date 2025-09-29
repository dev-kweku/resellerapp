import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware();

// Ensure Clerk runs on all app and API routes (excluding Next static assets)
export const config = {
  matcher: [
    "/((?!_next|.*\\..*|favicon.ico).*)",
  ],
};
