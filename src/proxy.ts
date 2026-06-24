import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"

const isPublicRoute = createRouteMatcher(["/sign-in(.*)", "/sign-up(.*)"])

export default clerkMiddleware(async (auth, req) => {
  if (isPublicRoute(req)) {
    const authObj = await auth()
    if (authObj.userId) {
      const dashboard = new URL("/dashboard", req.url)
      return NextResponse.redirect(dashboard)
    }
    return
  }

  await auth.protect()
})

export const config = {
  matcher: [
    "/((?!_next|static|favicon.ico).*)",
    "/",
    "/(api|trpc)(.*)",
  ],
}
