declare namespace App {
  interface Locals {
    /** Set by the middleware on the pages it protects. */
    session?: import("@/server/session").Session;
  }
}
