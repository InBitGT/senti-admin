export type StaffRole = "admin" | "support";

export interface Claims {
  sub: number;
  email: string;
  full_name: string;
  role: StaffRole;
  exp: number;
  iat: number;
}
