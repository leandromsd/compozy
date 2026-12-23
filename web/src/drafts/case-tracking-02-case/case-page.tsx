/** The scroll area of one case. Its width, not the window, decides the layout of what is inside. */
import type { ReactNode } from "react";

import { PageContent } from "@compozy/ui";

export function CasePage({ children }: { children: ReactNode }) {
  return (
    <div className="@container/case min-h-0 flex-1 overflow-y-auto">
      <PageContent className="px-4 @md/case:px-6 @2xl/case:px-9" density="comfortable">
        {children}
      </PageContent>
    </div>
  );
}
