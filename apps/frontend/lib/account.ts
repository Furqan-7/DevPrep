/** Client for the signed-in user's account (apps/backend account.controller.ts). */

import api, { call } from "@/lib/api";

export interface AccountInfo {
  username: string;
  email: string;
  hasPassword: boolean;
  providers: string[];
}

export const PASSWORD_MIN = 8;

export const getAccount = () => call(api.get<{ account: AccountInfo }>("/api/account")).then((d) => d.account);

export const updateName = (username: string) => call(api.patch<{ username: string }>("/api/account", { username })).then((d) => d.username);

export const changePassword = (newPassword: string, currentPassword?: string) => call(api.post("/api/account/password", { currentPassword, newPassword }));

export const deleteAccount = (password?: string) => call(api.delete("/api/account", { data: { confirm: "DELETE", password } }));
