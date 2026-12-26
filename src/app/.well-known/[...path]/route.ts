import { auth } from "@/lib/auth";

// OAuth discovery documents live at the root of the domain, outside /api/auth.
export const GET = auth.handler;
