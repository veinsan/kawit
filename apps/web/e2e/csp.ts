import { expect, type Page } from "@playwright/test";

// Chrome reports CSP blocks outside the console API, so a listener added before any page
// script re-logs them where Playwright can see them. Call the returned check at the end.
export async function watchCsp(page: Page): Promise<() => void> {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (message.text().startsWith("CSP violation")) violations.push(message.text());
  });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) => console.error(`CSP violation: ${e.violatedDirective} ${e.blockedURI}`));
  });
  return () => expect(violations).toEqual([]);
}
