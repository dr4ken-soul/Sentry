import type { PrivyInterface } from "@privy-io/react-auth";

declare global {
  interface Window {
    __sentryPrivy?: PrivyInterface;
  }
}

export {};
