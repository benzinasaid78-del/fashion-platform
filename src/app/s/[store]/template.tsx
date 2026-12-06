import type { ReactNode } from "react";

// A template (unlike a layout) is created again on each navigation, so every page eases in.
export default function Template({ children }: { children: ReactNode }) {
  return <div className="page-in">{children}</div>;
}
