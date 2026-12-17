import "server-only";
import type { User } from "@clerk/nextjs/server";

export function verifiedEmail(user: User) {
  const email = user.primaryEmailAddress;
  return email?.verification?.status === "verified" ? email.emailAddress.toLowerCase() : null;
}

export function isOwner(user: User) {
  return verifiedEmail(user) === "marcellomachado77@gmail.com";
}

export function isAdministrator(user: User) {
  return isOwner(user) || user.privateMetadata.senacAdminGranted === true;
}
