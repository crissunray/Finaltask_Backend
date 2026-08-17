export interface RequestUser {
  id: number;
  email: string;
  role: string;
}

export interface AuthenticatedRequest {
  user: RequestUser;
}
