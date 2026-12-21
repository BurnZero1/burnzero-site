import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Keep existing logo URLs working across the site.
export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname !== "/logo.png") {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = "/brand-logo.png";
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/logo.png"],
};

