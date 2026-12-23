/** Client for the signed-in user's account (apps/backend account.controller.ts). */

import api, { call } from "@/lib/api";

export interface AccountInfo {
  username: string;
  email: string;
  hasPassword: boolean;
  providers: string[];
}

export const PASSWORD_MIN = 8;
export const NAME_MIN = 2;
export const NAME_MAX = 50;

export const getAccount = () => call(api.get<{ account: AccountInfo }>("/api/account")).then((d) => d.account);

export const updateName = (username: string) => call(api.patch<{ username: string }>("/api/account", { username })).then((d) => d.username);

/** Changing the password signs out every other device; this one carries on with the new token. */
export async function changePassword(newPassword: string, currentPassword?: string) {
  const { token } = await call(api.post<{ token?: string }>("/api/account/password", { currentPassword, newPassword }));
  if (token) localStorage.setItem("token", token);
}

export const deleteAccount = (password?: string) => call(api.delete("/api/account", { data: { confirm: "DELETE", password } }));
