/** Whether the program stands still for this person: during a technical break it works only for the administrator and the testers. */
export const isFrozen = (user) => Boolean(user?.pause && !user.admin && !user.tester);
/** What still works during a break: the rights of the owner, leaving, and updates, which may be what everybody waits for. */
export const DURING_BREAK = new Set(["adminCode", "adminSite", "signOut", "checkUpdate", "update"]);
/** The status beside the photo, or "". */
export const statusOf = (user) => user?.admin ? "admin" : user?.tester ? "tester" : "";
