export interface JwtPayload {
  sub: string;
  username: string;
  role: string;
}

export interface AuthUser {
  id: string;
  username: string;
  role: string;
}
